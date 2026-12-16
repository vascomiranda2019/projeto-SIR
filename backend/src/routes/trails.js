import { Router } from 'express';
import Trail from '../models/Trail.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler, HttpError } from '../middleware/errors.js';

const router = Router();
const difficulties = new Set(['facil', 'moderado', 'dificil']);

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

function requiredText(value, field, maxLength) {
  if (typeof value !== 'string' || !value.trim()) throw new HttpError(400, `Indique ${field}.`);
  const text = value.trim();
  if (text.length > maxLength) throw new HttpError(400, `${field} pode ter no máximo ${maxLength} caracteres.`);
  return text;
}

function boundedNumber(value, field, min, max, integer = false) {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value < min ||
    value > max ||
    (integer && !Number.isInteger(value))
  ) {
    throw new HttpError(400, `Indique ${field} válido.`);
  }
  return value;
}

function cleanPoint(value, field) {
  if (!isObject(value)) throw new HttpError(400, `Indique ${field}.`);
  return {
    latitude: boundedNumber(value.latitude, `${field} (latitude)`, -90, 90),
    longitude: boundedNumber(value.longitude, `${field} (longitude)`, -180, 180)
  };
}

function cleanTrail(body) {
  if (!isObject(body)) throw new HttpError(400, 'Indique os dados do percurso.');
  if (!difficulties.has(body.difficulty)) throw new HttpError(400, 'Dificuldade inválida.');
  if (!isObject(body.startLocation)) throw new HttpError(400, 'Indique o local de início.');
  if (!isObject(body.endLocation)) throw new HttpError(400, 'Indique o local de fim.');

  const routeCoordinates = body.routeCoordinates === undefined ? [] : body.routeCoordinates;
  if (!Array.isArray(routeCoordinates) || routeCoordinates.length > 2000) {
    throw new HttpError(400, 'Indique uma lista válida de coordenadas do percurso.');
  }

  return {
    name: requiredText(body.name, 'o nome do percurso', 100),
    description: requiredText(body.description, 'a descrição', 2000),
    difficulty: body.difficulty,
    distanceKm: boundedNumber(body.distanceKm, 'a distância', 0.01, 10000),
    durationMinutes: boundedNumber(body.durationMinutes, 'a duração', 1, 100000, true),
    elevationGainM:
      body.elevationGainM === undefined
        ? 0
        : boundedNumber(body.elevationGainM, 'o desnível acumulado', 0, 100000),
    startLocation: {
      name: requiredText(body.startLocation.name, 'o nome do local de início', 100),
      ...cleanPoint(body.startLocation, 'as coordenadas do local de início')
    },
    endLocation: {
      name: requiredText(body.endLocation.name, 'o nome do local de fim', 100),
      ...cleanPoint(body.endLocation, 'as coordenadas do local de fim')
    },
    routeCoordinates: routeCoordinates.map((point, index) =>
      cleanPoint(point, `a coordenada ${index + 1}`)
    )
  };
}

// GET /api/trails
router.get('/', asyncHandler(async (req, res) => {
  const trails = await Trail.find();
  res.json({ trails });
}));

// GET /api/trails/:id
router.get('/:id', asyncHandler(async (req, res) => {
  const trail = await Trail.findById(req.params.id);
  if (!trail) throw new HttpError(404, 'Percurso não encontrado.');
  res.json({ trail });
}));

// POST /api/trails/:id/reports { status, comment? }
router.post('/:id/reports', requireAuth, asyncHandler(async (req, res) => {
  if (!isObject(req.body)) throw new HttpError(400, 'Indique o estado do percurso.');
  const statuses = new Set(['transitavel', 'cuidado', 'intransitavel']);
  if (!statuses.has(req.body.status)) throw new HttpError(400, 'Estado do percurso inválido.');

  let comment = '';
  if (req.body.comment !== undefined) {
    if (typeof req.body.comment !== 'string') throw new HttpError(400, 'O comentário tem de ser texto.');
    comment = req.body.comment.trim();
    if (comment.length > 500) throw new HttpError(400, 'O comentário pode ter no máximo 500 caracteres.');
  }

  const trail = await Trail.findByIdAndUpdate(
    req.params.id,
    {
      $push: {
        reports: {
          status: req.body.status,
          comment,
          reportedBy: req.user.id
        }
      }
    },
    { new: true, runValidators: true }
  );
  if (!trail) throw new HttpError(404, 'Percurso não encontrado.');

  req.app.get('io').emit('trail:updated', trail);
  res.status(201).json({ trail });
}));

// POST /api/trails
router.post('/', requireAuth, asyncHandler(async (req, res) => {
  const trail = await Trail.create({ ...cleanTrail(req.body), createdBy: req.user.id });
  req.app.get('io').emit('trail:created', trail);
  res.status(201).json({ trail });
}));

export default router;
