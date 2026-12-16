// Dados de exemplo para desenvolvimento e demonstração: npm run seed
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { config } from '../src/config/env.js';
import User from '../src/models/User.js';

// O seed apaga dados: fora de uma base de dados local só corre com --force
const local = /\/\/(localhost|127\.0\.0\.1)[:/]/.test(config.mongoUri);
if (!local && !process.argv.includes('--force')) {
  throw new Error('O seed apaga as contas existentes. Para o correr fora de uma base de dados local, use: npm run seed -- --force');
}

// Contas de demonstração. A palavra-passe vem de SEED_PASSWORD no .env.
const seedPassword = process.env.SEED_PASSWORD;
if (!seedPassword) throw new Error('Defina SEED_PASSWORD no .env antes de correr o seed.');
if (seedPassword.length < 6 || Buffer.byteLength(seedPassword) > 72) throw new Error('SEED_PASSWORD deve ter entre 6 e 72 caracteres.');

await mongoose.connect(config.mongoUri);
await User.deleteMany({});

const passwordHash = await bcrypt.hash(seedPassword, 10);
await User.create([
  { name: 'Ana Silva', email: 'ana@example.com', passwordHash },
  { name: 'Rui Martins', email: 'rui@example.com', passwordHash },
  { name: 'Tiago Lopes', email: 'tiago@example.com', passwordHash }
]);

// A Parte 2 acrescenta aqui os percursos, as atividades e as mensagens de exemplo

console.log('Criados 3 utilizadores de demonstração.');
await mongoose.disconnect();
