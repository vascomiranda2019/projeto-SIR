// Dados de exemplo para desenvolvimento e demonstração: npm run seed
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { config } from '../src/config/env.js';
import User from '../src/models/User.js';
import Trail from '../src/models/Trail.js';
import Activity from '../src/models/Activity.js';
import Message from '../src/models/Message.js';

// O seed apaga dados: fora de uma base de dados local só corre com --force
const local = /\/\/(localhost|127\.0\.0\.1)[:/]/.test(config.mongoUri);
if (!local && !process.argv.includes('--force')) {
  throw new Error('O seed apaga utilizadores, percursos, atividades e mensagens. Para o correr fora de uma base local, use: npm run seed -- --force');
}

// Contas de demonstração. A palavra-passe vem de SEED_PASSWORD no .env.
const seedPassword = process.env.SEED_PASSWORD;
if (!seedPassword) throw new Error('Defina SEED_PASSWORD no .env antes de correr o seed.');
if (seedPassword.length < 6 || Buffer.byteLength(seedPassword) > 72) throw new Error('SEED_PASSWORD deve ter entre 6 e 72 caracteres.');

await mongoose.connect(config.mongoUri);
try {
  await Message.deleteMany({});
  await Activity.deleteMany({});
  await Trail.deleteMany({});
  await User.deleteMany({});

  const passwordHash = await bcrypt.hash(seedPassword, 10);
  const [ana, rui, tiago] = await User.create([
    { name: 'Ana Silva', email: 'ana@example.com', passwordHash },
    { name: 'Rui Martins', email: 'rui@example.com', passwordHash },
    { name: 'Tiago Lopes', email: 'tiago@example.com', passwordHash }
  ]);

  const trails = await Trail.create([
    {
      name: 'Santa Luzia',
      description: 'Percurso de demonstração entre o centro de Viana e o Santuário de Santa Luzia.',
      category: 'caminhada',
      difficulty: 'moderado',
      distanceKm: 2.8,
      durationMinutes: 90,
      startLocation: {
        name: 'Praça da República',
        latitude: 41.6933,
        longitude: -8.8284
      },
      endLocation: {
        name: 'Santuário de Santa Luzia',
        latitude: 41.7015,
        longitude: -8.8351
      },
      routeCoordinates: [
        { latitude: 41.6933, longitude: -8.8284 },
        { latitude: 41.6961, longitude: -8.8311 },
        { latitude: 41.6988, longitude: -8.8334 },
        { latitude: 41.7015, longitude: -8.8351 }
      ],
      reports: [{ status: 'transitavel', comment: 'Percurso de demonstração.', reportedBy: ana._id }],
      createdBy: ana._id
    },
    {
      name: 'Ecopista do Lima',
      description: 'Troço de demonstração junto ao rio Lima, com início na zona ribeirinha de Viana.',
      category: 'ciclismo',
      difficulty: 'facil',
      distanceKm: 2.4,
      durationMinutes: 45,
      startLocation: {
        name: 'Ponte Eiffel, margem norte',
        latitude: 41.6928,
        longitude: -8.8184
      },
      endLocation: {
        name: 'Margem do Lima, Darque',
        latitude: 41.6858,
        longitude: -8.8062
      },
      routeCoordinates: [
        { latitude: 41.6928, longitude: -8.8184 },
        { latitude: 41.6904, longitude: -8.8141 },
        { latitude: 41.6881, longitude: -8.8102 },
        { latitude: 41.6858, longitude: -8.8062 }
      ],
      createdBy: rui._id
    },
    {
      name: 'Praia do Cabedelo',
      description: 'Pequeno circuito costeiro de demonstração junto à Praia do Cabedelo; os pontos da linha são aproximados.',
      category: 'outra',
      difficulty: 'facil',
      distanceKm: 3.8,
      durationMinutes: 65,
      startLocation: {
        name: 'Praia do Cabedelo',
        latitude: 41.6768,
        longitude: -8.8292
      },
      endLocation: {
        name: 'Praia do Cabedelo (circuito)',
        latitude: 41.6768,
        longitude: -8.8292
      },
      routeCoordinates: [
        { latitude: 41.6768, longitude: -8.8292 },
        { latitude: 41.6747, longitude: -8.8335 },
        { latitude: 41.6732, longitude: -8.8305 },
        { latitude: 41.6738, longitude: -8.8265 },
        { latitude: 41.6771, longitude: -8.8264 },
        { latitude: 41.6768, longitude: -8.8292 }
      ],
      createdBy: tiago._id
    }
  ]);

  const futureDate = (days, hour) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    date.setHours(hour, 0, 0, 0);
    return date;
  };
  const activities = await Activity.create([
    {
      trail: trails[0]._id,
      organizer: ana._id,
      category: 'outra',
      description: 'Subida ao santuário e pausa para apreciar a vista.',
      startsAt: futureDate(2, 9),
      meetingPoint: `Percurso: ${trails[0].name}`,
      maxParticipants: 8,
      participants: [ana._id, rui._id]
    },
    {
      trail: trails[1]._id,
      organizer: rui._id,
      category: 'outra',
      description: 'Passeio tranquilo junto ao rio Lima.',
      startsAt: futureDate(4, 10),
      meetingPoint: `Percurso: ${trails[1].name}`,
      maxParticipants: 10,
      participants: [rui._id, tiago._id]
    },
    {
      trail: trails[2]._id,
      organizer: tiago._id,
      category: 'surf',
      description: 'Caminhada costeira pelo Cabedelo.',
      startsAt: futureDate(6, 15),
      meetingPoint: `Percurso: ${trails[2].name}`,
      maxParticipants: 6,
      participants: [tiago._id, ana._id]
    }
  ]);

  await Message.create([
    {
      activity: activities[0]._id,
      sender: ana._id,
      senderName: ana.name,
      content: 'Encontramo-nos às nove na Praça da República.'
    },
    {
      activity: activities[0]._id,
      sender: rui._id,
      senderName: rui.name,
      content: 'Combinado, levo água para a subida.'
    },
    {
      activity: activities[1]._id,
      sender: rui._id,
      senderName: rui.name,
      content: 'A ecopista é plana e adequada a um passeio tranquilo.'
    },
    {
      activity: activities[2]._id,
      sender: ana._id,
      senderName: ana.name,
      content: 'Levo calçado confortável para a zona da praia.'
    }
  ]);

  console.log('Criados 3 utilizadores, 3 percursos, 3 atividades e 4 mensagens de demonstração.');
} finally {
  await mongoose.disconnect();
}
