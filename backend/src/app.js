// Montagem da aplicação: Express (API REST), Socket.IO (tempo real), middlewares e rotas.
// A ordem importa: primeiro CORS e leitura de JSON, depois as rotas, e no fim o tratamento de erros.

import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import { config } from './config/env.js';
import authRoutes from './routes/auth.js';
import activityRoutes from './routes/activities.js';
import trailRoutes from './routes/trails.js';
import weatherRoutes from './routes/weather.js';
import { registerSockets } from './sockets/index.js';
import { errorHandler, notFound } from './middleware/errors.js';

const require = createRequire(import.meta.url);

// Cria a app sem a pôr a escutar numa porta: o server.js arranca-a e os testes usam-na diretamente.
// Devolve { app, server, io } (Express, servidor HTTP e Socket.IO).
export function createServer() {
  const app = express();
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', 1);
  const server = http.createServer(app);
  const io = new Server(server, { cors: { origin: config.clientUrl } });
  app.set('io', io);
  registerSockets(io);

  app.use(cors({ origin: config.clientUrl }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes);
  app.use('/api/trails', trailRoutes);
  app.use('/api/activities', activityRoutes);
  app.use('/api/weather', weatherRoutes);
  app.use('/api', notFound);

  // O frontend é servido pelo mesmo servidor, o que simplifica o deployment
  app.use('/vendor/leaflet', express.static(path.dirname(require.resolve('leaflet/dist/leaflet.js'))));
  app.use(express.static(path.join(config.root, 'frontend/public')));

  app.use(errorHandler);
  return { app, server, io };
}
