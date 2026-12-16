import mongoose from 'mongoose';
import Activity from '../models/Activity.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { verifyToken } from '../middleware/auth.js';

const roomFor = (activityId) => `activity:${activityId}`;
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

function acknowledge(callback, response) {
  if (typeof callback === 'function') callback(response);
}

function publicMessage(message) {
  const senderId = message.sender?._id || message.sender;
  return {
    id: message._id.toString(),
    activityId: (message.activity?._id || message.activity).toString(),
    content: message.content,
    sender: {
      id: senderId.toString(),
      name: message.senderName
    },
    createdAt: message.createdAt
  };
}

function participantIsPresent(activity, userId) {
  return activity?.participants?.some((participant) => participant.toString() === userId);
}

async function onlineUsers(io, activityId) {
  const sockets = await io.in(roomFor(activityId)).fetchSockets();
  return new Set(sockets.map((socket) => socket.data.user.id)).size;
}

async function publishOnline(io, activityId) {
  const count = await onlineUsers(io, activityId);
  io.to(roomFor(activityId)).emit('chat:online', { activityId, count });
  return count;
}

function socketError(error, callback, context) {
  if (error instanceof mongoose.Error) {
    console.error(error);
    acknowledge(callback, { ok: false, error: 'Erro ao aceder à conversa.' });
    return;
  }
  console.error(context, error);
  acknowledge(callback, { ok: false, error: 'Erro interno do servidor.' });
}

export function registerSockets(io) {
  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;
    const user = typeof token === 'string' ? verifyToken(token) : null;
    if (!user || typeof user.id !== 'string' || typeof user.name !== 'string') {
      next(new Error('É preciso iniciar sessão.'));
      return;
    }

    try {
      const account = await User.findById(user.id).select('name isDeleted');
      if (!account || account.isDeleted) {
        next(new Error('É preciso iniciar sessão.'));
        return;
      }
      socket.data.user = { id: user.id, name: account.name };
      next();
    } catch (error) {
      console.error('Socket authentication failed:', error);
      next(new Error('Não foi possível iniciar sessão.'));
    }
  });

  io.on('connection', (socket) => {
    const watchedActivities = new Set();
    socket.join(`user:${socket.data.user.id}`);

    socket.on('activity:watch', async (payload, callback) => {
      if (!isObject(payload) || typeof payload.activityId !== 'string' || !mongoose.isValidObjectId(payload.activityId)) {
        acknowledge(callback, { ok: false, error: 'Identificador de atividade inválido.' });
        return;
      }

      try {
        const activity = await Activity.findById(payload.activityId).select('participants');
        if (!activity) {
          acknowledge(callback, { ok: false, error: 'Atividade não encontrada.' });
          return;
        }
        if (!participantIsPresent(activity, socket.data.user.id)) {
          acknowledge(callback, { ok: false, error: 'Só os participantes podem aceder à conversa.' });
          return;
        }

        await socket.join(roomFor(payload.activityId));
        watchedActivities.add(payload.activityId);
        const count = await publishOnline(io, payload.activityId);
        acknowledge(callback, { ok: true, activityId: payload.activityId, count });
      } catch (error) {
        socketError(error, callback, 'Falha ao entrar na conversa:');
      }
    });

    socket.on('activity:unwatch', async (payload, callback) => {
      if (!isObject(payload) || typeof payload.activityId !== 'string' || !mongoose.isValidObjectId(payload.activityId)) {
        acknowledge(callback, { ok: false, error: 'Identificador de atividade inválido.' });
        return;
      }
      if (!watchedActivities.has(payload.activityId)) {
        acknowledge(callback, { ok: false, error: 'Não está nesta conversa.' });
        return;
      }

      try {
        await socket.leave(roomFor(payload.activityId));
        watchedActivities.delete(payload.activityId);
        const count = await publishOnline(io, payload.activityId);
        acknowledge(callback, { ok: true, activityId: payload.activityId, count });
      } catch (error) {
        socketError(error, callback, 'Falha ao sair da conversa:');
      }
    });

    socket.on('chat:send', async (payload, callback) => {
      if (
        !isObject(payload) ||
        typeof payload.activityId !== 'string' ||
        !mongoose.isValidObjectId(payload.activityId) ||
        typeof payload.content !== 'string' ||
        !payload.content.trim() ||
        payload.content.trim().length > 2000
      ) {
        acknowledge(callback, { ok: false, error: 'Indique uma mensagem válida (máximo 2000 caracteres).' });
        return;
      }

      try {
        const activity = await Activity.findById(payload.activityId).select('participants');
        if (!activity) {
          acknowledge(callback, { ok: false, error: 'Atividade não encontrada.' });
          return;
        }
        if (!participantIsPresent(activity, socket.data.user.id)) {
          acknowledge(callback, { ok: false, error: 'Só os participantes podem enviar mensagens.' });
          return;
        }

        const saved = await Message.create({
          activity: activity._id,
          sender: socket.data.user.id,
          senderName: socket.data.user.name,
          content: payload.content.trim()
        });
        const message = publicMessage(saved);
        io.to(roomFor(payload.activityId)).emit('chat:message', message);
        acknowledge(callback, { ok: true, message });
      } catch (error) {
        socketError(error, callback, 'Falha ao enviar mensagem:');
      }
    });

    socket.on('disconnect', () => {
      for (const activityId of watchedActivities) {
        publishOnline(io, activityId).catch((error) => console.error('Falha ao atualizar presença da conversa:', error));
      }
    });
  });
}
