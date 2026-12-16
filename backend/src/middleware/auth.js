// Autenticação com JWT: criar e verificar tokens, e proteger rotas.
// Usado pelas rotas de contas, pelas rotas da Parte 2 e pelo Socket.IO.

import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import User from '../models/User.js';

// Cria o token de sessão (JWT) com o id e o nome do utilizador. Expira ao fim de 7 dias.
export function signToken(user) {
  return jwt.sign({ id: user._id.toString(), name: user.name }, config.jwtSecret, { expiresIn: '7d' });
}

// Devolve { id, name } ou null se o token for inválido
export function verifyToken(token) {
  try {
    return jwt.verify(token, config.jwtSecret);
  } catch {
    return null;
  }
}

// Middleware para rotas protegidas: exige o cabeçalho "Authorization: Bearer <token>".
// Se o token for válido, põe o utilizador em req.user ({ id, name }); senão responde 401.
export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const user = header.startsWith('Bearer ') ? verifyToken(header.slice(7)) : null;
  if (!user) return res.status(401).json({ error: 'É preciso iniciar sessão.' });

  try {
    const account = await User.findById(user.id).select('isDeleted');
    if (!account || account.isDeleted) {
      return res.status(401).json({ error: 'É preciso iniciar sessão.' });
    }
  } catch (error) {
    return next(error);
  }

  req.user = user;
  next();
}
