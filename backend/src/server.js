// Ponto de entrada (npm start / npm run dev): liga ao MongoDB e põe o servidor a escutar na porta configurada.

import mongoose from 'mongoose';
import { config } from './config/env.js';
import { createServer } from './app.js';

const { server } = createServer();

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') console.error(`A porta ${config.port} já está a ser usada. Feche o outro servidor ou mude PORT no .env.`);
  else console.error(err);
  process.exit(1);
});

// Só começa a aceitar pedidos depois de a ligação ao MongoDB estar feita
mongoose
  .connect(config.mongoUri)
  .then(() => server.listen(config.port, () => console.log(`VianaUnbound em http://localhost:${config.port}`)))
  .catch((err) => {
    console.error('Erro ao ligar ao MongoDB:', err.message);
    process.exit(1);
  });
