import mongoose from 'mongoose';
import { Router } from 'express';
import Activity from '../models/Activity.js';
import Message from '../models/Message.js';
import Trail from '../models/Trail.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler, HttpError } from '../middleware/errors.js';
import { boundedNumber } from '../utils/validation.js';

const router = Router();
const DELETED_USER_NAME = 'Utilizador removido';
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

function requiredText(value, field, maxLength) {
  if (typeof value !== 'string' || !value.trim()) throw new HttpError(400, `Indique ${field}.`);
  const text = value.trim();
  if (text.length > maxLength) throw new HttpError(400, `${field} pode ter no máximo ${maxLength} caracteres.`);
  return text;
}

export function cleanActivity(body) {
  if (!isObject(body)) throw new HttpError(400, 'Indique os dados da atividade.');
  const category = requiredText(body.category, 'a categoria', 50);
  let trailId = null;
  if (body.trailId !== undefined && body.trailId !== null && body.trailId !== '') {
    if (typeof body.trailId !== 'string' || !mongoose.isValidObjectId(body.trailId)) {
      throw new HttpError(400, 'Identificador do percurso inválido.');
    }
    trailId = body.trailId;
  }
  let location;
  if (trailId && body.location !== undefined) {
    throw new HttpError(400, 'Uma atividade associada a um percurso não pode ter outra localização.');
  }
  if (!trailId && body.location === undefined) {
    throw new HttpError(400, 'Selecione um ponto no mapa para a atividade.');
  }
  if (body.location !== undefined) {
    if (!isObject(body.location)) throw new HttpError(400, 'Selecione um ponto de encontro válido.');
    location = {
      latitude: boundedNumber(body.location.latitude, 'a latitude do ponto de encontro', -90, 90),
      longitude: boundedNumber(body.location.longitude, 'a longitude do ponto de encontro', -180, 180)
    };
    if (body.location.name !== undefined) {
      location.name = requiredText(body.location.name, 'o nome do ponto de encontro', 150);
    }
  }
  if (typeof body.startsAt !== 'string' || !body.startsAt.trim()) {
    throw new HttpError(400, 'Indique a data e hora da atividade.');
  }
  const startsAt = new Date(body.startsAt);
  if (Number.isNaN(startsAt.getTime()) || startsAt.getTime() <= Date.now()) {
    throw new HttpError(400, 'A data e hora da atividade têm de ser futuras.');
  }
  if (
    typeof body.maxParticipants !== 'number' ||
    !Number.isInteger(body.maxParticipants) ||
    body.maxParticipants < 1 ||
    body.maxParticipants > 1000
  ) {
    throw new HttpError(400, 'O limite deve ser um número inteiro entre 1 e 1000.');
  }

  let description = '';
  if (body.description !== undefined) {
    if (typeof body.description !== 'string') throw new HttpError(400, 'A descrição tem de ser texto.');
    description = body.description.trim();
    if (description.length > 2000) throw new HttpError(400, 'A descrição pode ter no máximo 2000 caracteres.');
  }

  return {
    trailId,
    category,
    location,
    description,
    startsAt,
    meetingPoint: trailId ? '' : requiredText(body.meetingPoint, 'o ponto de encontro', 150),
    maxParticipants: body.maxParticipants
  };
}

function assertActivityIsOpen(activity) {
  if (activity.status !== 'scheduled') throw new HttpError(409, 'A atividade foi cancelada.');
  if (new Date(activity.startsAt).getTime() <= Date.now()) {
    throw new HttpError(409, 'A atividade já começou ou terminou.');
  }
}

function hasParticipant(activity, userId) {
  return activity.participants.some((participant) => participant.toString() === userId);
}

async function findActivity(id) {
  const activity = await Activity.findById(id);
  if (!activity) throw new HttpError(404, 'Atividade não encontrada.');
  return activity;
}

const accountNamePaths = [
  { path: 'organizer', select: 'name isDeleted' },
  { path: 'participants', select: 'name isDeleted' }
];

function activityWithAccountNames(activity) {
  const data = activity.toObject({ depopulate: true });
  const participantIds = data.participants;
  return {
    ...data,
    organizerName: activity.organizer?.isDeleted || !activity.organizer
      ? DELETED_USER_NAME
      : activity.organizer.name,
    participantNames: activity.participants.map((participant, index) => ({
      id: participantIds[index],
      name: participant?.isDeleted || !participant ? DELETED_USER_NAME : participant.name
    }))
  };
}

// GET /api/activities
router.get('/', asyncHandler(async (req, res) => {
  const activities = await Activity.find();
  const populated = await Activity.populate(activities, accountNamePaths);
  res.json({ activities: populated.map(activityWithAccountNames) });
}));

// GET /api/activities/:id
router.get('/:id', asyncHandler(async (req, res) => {
  const activity = await findActivity(req.params.id);
  const populated = await Activity.populate(activity, accountNamePaths);
  res.json({ activity: activityWithAccountNames(populated) });
}));

// GET /api/activities/:id/messages
router.get('/:id/messages', requireAuth, asyncHandler(async (req, res) => {
  const activity = await findActivity(req.params.id);
  if (!hasParticipant(activity, req.user.id)) {
    throw new HttpError(403, 'Só os participantes podem consultar a conversa.');
  }

  const messages = await Message.find({ activity: activity._id })
    .sort({ createdAt: 1 })
    .populate('sender', 'name isDeleted');
  res.json({
    messages: messages.map((message) => ({
      id: message._id,
      activityId: message.activity,
      content: message.content,
      sender: {
        id: message.sender?._id || message.sender,
        name: message.sender?.isDeleted || !message.sender
          ? DELETED_USER_NAME
          : message.senderName || message.sender.name
      },
      createdAt: message.createdAt
    }))
  });
}));

// POST /api/activities { trailId?, category, startsAt, meetingPoint?, location?, maxParticipants, description? }
router.post('/', requireAuth, asyncHandler(async (req, res) => {
  const input = cleanActivity(req.body);
  const trail = input.trailId ? await Trail.findById(input.trailId) : null;
  if (input.trailId && !trail) throw new HttpError(404, 'Percurso não encontrado.');

  const activity = await Activity.create({
    trail: trail?._id || null,
    organizer: req.user.id,
    category: input.category,
    description: input.description,
    startsAt: input.startsAt,
    meetingPoint: trail ? `Percurso: ${trail.name}` : input.meetingPoint,
    location: input.location,
    maxParticipants: input.maxParticipants,
    participants: [req.user.id]
  });
  req.app.get('io').emit('activity:created', activity);
  res.status(201).json({ activity });
}));

// POST /api/activities/:id/join
router.post('/:id/join', requireAuth, asyncHandler(async (req, res) => {
  const activity = await findActivity(req.params.id);
  assertActivityIsOpen(activity);
  if (hasParticipant(activity, req.user.id)) {
    throw new HttpError(409, 'Já está inscrito nesta atividade.');
  }

  const updated = await Activity.findOneAndUpdate(
    {
      _id: req.params.id,
      status: 'scheduled',
      startsAt: { $gt: new Date() },
      participants: { $ne: req.user.id },
      $expr: { $lt: [{ $size: '$participants' }, '$maxParticipants'] }
    },
    { $addToSet: { participants: req.user.id } },
    { new: true, runValidators: true }
  );
  if (!updated) {
    const latest = await findActivity(req.params.id);
    assertActivityIsOpen(latest);
    if (hasParticipant(latest, req.user.id)) {
      throw new HttpError(409, 'Já está inscrito nesta atividade.');
    }
    if (latest.participants.length >= latest.maxParticipants) {
      throw new HttpError(409, 'A atividade já atingiu o limite de participantes.');
    }
    throw new HttpError(409, 'Não foi possível inscrever-se. Tente novamente.');
  }

  req.app.get('io').emit('activity:updated', updated);
  res.json({ activity: updated });
}));

// POST /api/activities/:id/leave
router.post('/:id/leave', requireAuth, asyncHandler(async (req, res) => {
  const activity = await findActivity(req.params.id);
  assertActivityIsOpen(activity);
  if (activity.organizer.toString() === req.user.id) {
    throw new HttpError(409, 'O organizador não pode sair; deve cancelar a atividade.');
  }
  if (!hasParticipant(activity, req.user.id)) {
    throw new HttpError(409, 'Não está inscrito nesta atividade.');
  }

  const updated = await Activity.findOneAndUpdate(
    {
      _id: req.params.id,
      status: 'scheduled',
      startsAt: { $gt: new Date() },
      organizer: { $ne: req.user.id },
      participants: req.user.id
    },
    { $pull: { participants: req.user.id } },
    { new: true, runValidators: true }
  );
  if (!updated) {
    const latest = await findActivity(req.params.id);
    assertActivityIsOpen(latest);
    if (latest.organizer.toString() === req.user.id) {
      throw new HttpError(409, 'O organizador não pode sair; deve cancelar a atividade.');
    }
    if (!hasParticipant(latest, req.user.id)) {
      throw new HttpError(409, 'Não está inscrito nesta atividade.');
    }
    throw new HttpError(409, 'Não foi possível sair da atividade. Tente novamente.');
  }

  req.app.get('io').emit('activity:updated', updated);
  res.json({ activity: updated });
}));

// POST /api/activities/:id/cancel { reason }
router.post('/:id/cancel', requireAuth, asyncHandler(async (req, res) => {
  const activity = await findActivity(req.params.id);
  if (activity.organizer.toString() !== req.user.id) {
    throw new HttpError(403, 'Só o organizador pode cancelar a atividade.');
  }
  if (activity.status !== 'scheduled') throw new HttpError(409, 'A atividade já foi cancelada.');
  const reason = requiredText(req.body?.reason, 'o motivo do cancelamento', 500);

  const cancelled = await Activity.findOneAndUpdate(
    { _id: req.params.id, organizer: req.user.id, status: 'scheduled' },
    { $set: { status: 'cancelled', cancellationReason: reason } },
    { new: true, runValidators: true }
  );
  if (!cancelled) throw new HttpError(409, 'A atividade já foi cancelada.');

  req.app.get('io').emit('activity:cancelled', cancelled);
  res.json({ activity: cancelled });
}));

export default router;
