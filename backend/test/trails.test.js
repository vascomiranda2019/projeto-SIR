import assert from 'node:assert/strict';
import test from 'node:test';

if (!process.env.JWT_SECRET) process.env.JWT_SECRET = 'test-secret-with-at-least-thirty-two-characters';

const [{ createServer }, { default: Trail }, { signToken }] = await Promise.all([
  import('../src/app.js'),
  import('../src/models/Trail.js'),
  import('../src/middleware/auth.js')
]);

const trailId = '507f1f77bcf86cd799439011';
const validInput = {
  name: 'Santa Luzia',
  description: 'Percurso com vista sobre Viana do Castelo.',
  difficulty: 'moderado',
  distanceKm: 5.2,
  durationMinutes: 120,
  startLocation: { name: 'Basílica de Santa Luzia', latitude: 41.7, longitude: -8.83 },
  routeCoordinates: [{ latitude: 41.7, longitude: -8.83 }]
};

test('as rotas de percursos listam, consultam e criam percursos', async () => {
  const { server, io } = createServer();
  const originalMethods = { find: Trail.find, findById: Trail.findById, create: Trail.create };
  const originalEmit = io.emit;
  const createdBy = '507f191e810c19729de860ea';
  let emitted;

  try {
    Trail.find = async () => [{ _id: trailId, name: 'Santa Luzia' }];
    Trail.findById = async (id) => (id === trailId ? { _id: trailId, name: 'Santa Luzia' } : null);
    Trail.create = async (data) => ({ _id: trailId, ...data });
    io.emit = (event, payload) => {
      emitted = { event, payload };
      return io;
    };

    await new Promise((resolve) => server.listen(0, resolve));
    const baseUrl = `http://127.0.0.1:${server.address().port}/api/trails`;

    const listResponse = await fetch(baseUrl);
    assert.equal(listResponse.status, 200);
    assert.deepEqual(await listResponse.json(), { trails: [{ _id: trailId, name: 'Santa Luzia' }] });

    const detailResponse = await fetch(`${baseUrl}/${trailId}`);
    assert.equal(detailResponse.status, 200);
    assert.deepEqual(await detailResponse.json(), { trail: { _id: trailId, name: 'Santa Luzia' } });

    const missingResponse = await fetch(`${baseUrl}/507f1f77bcf86cd799439012`);
    assert.equal(missingResponse.status, 404);

    const unauthorizedResponse = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validInput)
    });
    assert.equal(unauthorizedResponse.status, 401);

    const token = signToken({ _id: createdBy, name: 'Daniel' });
    const createResponse = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(validInput)
    });
    assert.equal(createResponse.status, 201);
    const { trail } = await createResponse.json();
    assert.equal(trail.name, validInput.name);
    assert.equal(trail.createdBy, createdBy);
    assert.deepEqual(emitted, { event: 'trail:created', payload: trail });

    const invalidResponse = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ...validInput, difficulty: 'impossivel' })
    });
    assert.equal(invalidResponse.status, 400);
  } finally {
    Trail.find = originalMethods.find;
    Trail.findById = originalMethods.findById;
    Trail.create = originalMethods.create;
    io.emit = originalEmit;
    await new Promise((resolve) => io.close(resolve));
  }
});

test('o modelo valida os limites das coordenadas do percurso', () => {
  const validTrail = new Trail({
    ...validInput,
    createdBy: '507f191e810c19729de860ea'
  });
  assert.equal(validTrail.validateSync(), undefined);

  const invalidTrail = new Trail({
    ...validInput,
    startLocation: { ...validInput.startLocation, latitude: 91 },
    createdBy: '507f191e810c19729de860ea'
  });
  assert.ok(invalidTrail.validateSync().errors['startLocation.latitude']);
});
