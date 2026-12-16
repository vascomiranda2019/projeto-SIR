// Rotas de contas (/api/auth): registo, login, perfil e gestão da conta.
// Todas as respostas de erro têm o formato { error: 'mensagem' } (ver middleware/errors.js).

import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import User, { PASSWORD_MIN, PASSWORD_MAX_BYTES } from '../models/User.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { asyncHandler, HttpError } from '../middleware/errors.js';

const router = Router();

// Dados do utilizador que podem sair na API (nunca o hash da palavra-passe)
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email });
// Resposta de sessão: token novo + dados públicos do utilizador
const session = (u) => ({ token: signToken(u), user: publicUser(u) });

// Hash de uma palavra-passe que não existe: usado quando o email não tem conta,
// para o login demorar o mesmo tempo e não revelar quais emails estão registados
const DUMMY_HASH = bcrypt.hashSync('palavra-passe-inexistente', 10);

// Contra ataques de força bruta: só os pedidos falhados contam para o limite
const attemptsLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Demasiadas tentativas. Tente de novo daqui a 15 minutos.' }
});

// Validação dos dados recebidos. Rejeitar o que não é texto impede injeções como { "$ne": null } no MongoDB.
const isText = (v) => typeof v === 'string';

function cleanName(name) {
  if (!isText(name) || !name.trim()) throw new HttpError(400, 'Indique o nome.');
  if (name.trim().length > 60) throw new HttpError(400, 'O nome pode ter no máximo 60 caracteres.');
  return name.trim();
}

function cleanEmail(email) {
  if (!isText(email) || !email.trim()) throw new HttpError(400, 'Indique o email.');
  const value = email.trim().toLowerCase();
  if (value.length > 254 || !/^\S+@\S+\.\S+$/.test(value)) throw new HttpError(400, 'Email inválido.');
  return value;
}

function checkNewPassword(password) {
  if (!isText(password)) throw new HttpError(400, 'Indique a palavra-passe.');
  if (password.length < PASSWORD_MIN) throw new HttpError(400, `A palavra-passe deve ter pelo menos ${PASSWORD_MIN} caracteres.`);
  if (Buffer.byteLength(password) > PASSWORD_MAX_BYTES) throw new HttpError(400, 'A palavra-passe é demasiado longa (máximo 72 caracteres).');
  return password;
}

// Carrega o utilizador da sessão com o hash e confirma a palavra-passe atual
async function userWithPassword(id, password) {
  if (!isText(password) || !password) throw new HttpError(400, 'Indique a palavra-passe atual.');
  const user = await User.findById(id).select('+passwordHash');
  if (!user) throw new HttpError(401, 'Conta não encontrada.');
  if (!(await bcrypt.compare(password, user.passwordHash))) throw new HttpError(403, 'Palavra-passe atual incorreta.');
  return user;
}

// POST /api/auth/register  { name, email, password }
// 201 { token, user } | 400 dados inválidos | 409 email já registado
router.post('/register', attemptsLimit, asyncHandler(async (req, res) => {
  const name = cleanName(req.body.name);
  const email = cleanEmail(req.body.email);
  const password = checkNewPassword(req.body.password);
  if (await User.findOne({ email })) throw new HttpError(409, 'Já existe uma conta com este email.');

  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 10) });
  res.status(201).json(session(user));
}));

// POST /api/auth/login  { email, password }
// 200 { token, user } | 400 dados em falta | 401 email ou palavra-passe incorretos
router.post('/login', attemptsLimit, asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!isText(email) || !isText(password) || !email.trim() || !password) {
    throw new HttpError(400, 'Email e palavra-passe são obrigatórios.');
  }
  const user = await User.findOne({
    email: email.trim().toLowerCase(),
    isDeleted: { $ne: true }
  }).select('+passwordHash');
  const valid = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !valid) throw new HttpError(401, 'Email ou palavra-passe incorretos.');
  res.json(session(user));
}));

// GET /api/auth/me  (sessão iniciada)
// 200 { user } | 401 sem sessão ou conta apagada
router.get('/me', requireAuth, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw new HttpError(401, 'Conta não encontrada.');
  res.json({ user: publicUser(user) });
}));

// PATCH /api/auth/me  { name }  (sessão iniciada)
// 200 { token, user } | 400 nome inválido. Devolve um token novo, porque o nome vai dentro do token.
router.patch('/me', requireAuth, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw new HttpError(401, 'Conta não encontrada.');
  user.name = cleanName(req.body.name);
  await user.save();
  res.json(session(user));
}));

// PUT /api/auth/password  { currentPassword, newPassword }  (sessão iniciada)
// 200 { token, user } | 400 palavra-passe nova inválida | 403 palavra-passe atual incorreta
router.put('/password', requireAuth, attemptsLimit, asyncHandler(async (req, res) => {
  const password = checkNewPassword(req.body.newPassword);
  const user = await userWithPassword(req.user.id, req.body.currentPassword);
  user.passwordHash = await bcrypt.hash(password, 10);
  await user.save();
  res.json(session(user));
}));

// DELETE /api/auth/me  { password }  (sessão iniciada)
// 204 sem corpo | 403 palavra-passe incorreta.
// Exige a palavra-passe, para não ser feito por engano ou com um token roubado.
router.delete('/me', requireAuth, attemptsLimit, asyncHandler(async (req, res) => {
  const user = await userWithPassword(req.user.id, req.body.password);
  user.name = 'Utilizador removido';
  user.email = `deleted-${user._id.toString()}@removed.invalid`;
  user.passwordHash = await bcrypt.hash(randomBytes(32).toString('hex'), 10);
  user.isDeleted = true;
  await user.save();
  req.app.get('io').in(`user:${user._id.toString()}`).disconnectSockets(true);
  res.status(204).end();
}));


export default router;
