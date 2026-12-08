// Configuração da aplicação: lê o .env e exporta os valores usados pelo resto do código.
// É o único sítio que lê process.env (exceto o seed), para a configuração ficar num só lugar.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
// O .env fica na raiz do repositório (ao lado do .env.example)
dotenv.config({ path: path.join(root, '.env') });

// Sem segredo não há sessões seguras: um valor por omissão estaria público no GitHub
if (!process.env.JWT_SECRET) throw new Error('Defina JWT_SECRET no .env (um texto longo e aleatório).');
if (process.env.JWT_SECRET.length < 32) console.warn('Aviso: JWT_SECRET curto. Use pelo menos 32 caracteres.');

// CLIENT_URL aceita várias origens separadas por vírgulas (ex.: app Ionic e site em produção)
const origins = (process.env.CLIENT_URL || '').split(',').map((s) => s.trim()).filter(Boolean);

export const config = {
  root,
  port: process.env.PORT || 3000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/vianaunbound',
  jwtSecret: process.env.JWT_SECRET,
  clientUrl: origins.length ? origins : '*',
  // Atrás de um proxy (Render, Railway...) o IP real do cliente vem no X-Forwarded-For
  trustProxy: process.env.TRUST_PROXY === '1'
};
