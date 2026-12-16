// Testes de integração das contas. A Parte 2 acrescenta os testes de percursos, atividades e tempo real.
// Precisam de um MongoDB a correr e de uma base de dados cujo nome contenha "test" (ver README).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { config } from '../src/config/env.js';
import { createServer } from '../src/app.js';

let server, base;
const password = crypto.randomBytes(9).toString('hex');

async function api(path, { token, body, method, raw } = {}) {
  const res = await fetch(base + path, {
    method: method || (body || raw ? 'POST' : 'GET'),
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: raw ?? (body ? JSON.stringify(body) : undefined)
  });
  const text = await res.text();
  return { status: res.status, data: text ? JSON.parse(text) : null, headers: res.headers };
}

const uniqueEmail = (name) => `${name.toLowerCase()}-${crypto.randomBytes(4).toString('hex')}@example.com`;

async function register(name) {
  const email = uniqueEmail(name);
  const { status, data } = await api('/api/auth/register', { body: { name, email, password } });
  assert.equal(status, 201);
  return { ...data, email };
}

before(async () => {
  assert.match(config.mongoUri, /test/, 'Use uma base de dados de teste (o nome deve conter "test").');
  await mongoose.connect(config.mongoUri);
  await mongoose.connection.dropDatabase();
  ({ server } = createServer());
  await new Promise((resolve) => server.listen(0, resolve));
  base = `http://localhost:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
});

test('registo, login e sessão', async () => {
  const ana = await register('Ana');
  assert.ok(ana.token);
  assert.equal(ana.user.passwordHash, undefined);

  const dup = await api('/api/auth/register', { body: { name: 'Ana', email: ana.email, password } });
  assert.equal(dup.status, 409);

  const wrong = await api('/api/auth/login', { body: { email: ana.email, password: 'errada' } });
  assert.equal(wrong.status, 401);

  const login = await api('/api/auth/login', { body: { email: ana.email, password } });
  assert.equal(login.status, 200);

  const me = await api('/api/auth/me', { token: login.data.token });
  assert.equal(me.data.user.name, 'Ana');
  assert.equal((await api('/api/auth/me')).status, 401);
  assert.equal((await api('/api/auth/me', { token: 'token-falso' })).status, 401);
});

test('validação do registo', async () => {
  const email = uniqueEmail('val');
  const cases = [
    { name: 123, email, password },
    { name: 'A', email: [email], password },
    { name: 'A', email: 'sem-arroba', password },
    { name: 'A', email, password: 123456 },
    { name: 'A', email, password: '12345' },
    { name: 'A', email, password: 'a'.repeat(73) }
  ];
  for (const body of cases) {
    const res = await api('/api/auth/register', { body });
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.ok(res.data.error);
  }

  // Espaços e maiúsculas no email são normalizados, tal como no login
  const ok = await api('/api/auth/register', { body: { name: '  Rui  ', email: `  ${email.toUpperCase()} `, password } });
  assert.equal(ok.status, 201);
  assert.equal(ok.data.user.email, email);
  assert.equal(ok.data.user.name, 'Rui');
  assert.equal((await api('/api/auth/login', { body: { email: ` ${email.toUpperCase()}`, password } })).status, 200);

  const malformed = await api('/api/auth/register', { raw: '{"name": "A",' });
  assert.equal(malformed.status, 400);
  assert.equal(malformed.data.error, 'O corpo do pedido não é JSON válido.');
});

test('login com dados de tipo errado', async () => {
  assert.equal((await api('/api/auth/login', { body: { email: { $ne: null }, password: 'x' } })).status, 400);
  assert.equal((await api('/api/auth/login', { body: { email: 'a@b.pt', password: 123 } })).status, 400);
});

test('gestão de utilizadores: nome, palavra-passe e apagar conta', async () => {
  const ana = await register('Ana');

  const renamed = await api('/api/auth/me', { token: ana.token, method: 'PATCH', body: { name: 'Ana Sofia' } });
  assert.equal(renamed.status, 200);
  assert.equal(renamed.data.user.name, 'Ana Sofia');
  assert.equal((await api('/api/auth/me', { token: renamed.data.token })).data.user.name, 'Ana Sofia');
  assert.equal((await api('/api/auth/me', { token: ana.token, method: 'PATCH', body: { name: '  ' } })).status, 400);

  const newPassword = password + '-nova';
  const badCurrent = await api('/api/auth/password', { token: ana.token, method: 'PUT', body: { currentPassword: 'errada', newPassword } });
  assert.equal(badCurrent.status, 403);
  const tooShort = await api('/api/auth/password', { token: ana.token, method: 'PUT', body: { currentPassword: password, newPassword: '123' } });
  assert.equal(tooShort.status, 400);
  const changed = await api('/api/auth/password', { token: ana.token, method: 'PUT', body: { currentPassword: password, newPassword } });
  assert.equal(changed.status, 200);
  assert.equal((await api('/api/auth/login', { body: { email: ana.email, password } })).status, 401);
  assert.equal((await api('/api/auth/login', { body: { email: ana.email, password: newPassword } })).status, 200);

  const badDelete = await api('/api/auth/me', { token: ana.token, method: 'DELETE', body: { password: 'errada' } });
  assert.equal(badDelete.status, 403);
  const deleted = await api('/api/auth/me', { token: ana.token, method: 'DELETE', body: { password: newPassword } });
  assert.equal(deleted.status, 204);
  assert.equal((await api('/api/auth/me', { token: ana.token })).status, 401);
  assert.equal((await api('/api/auth/login', { body: { email: ana.email, password: newPassword } })).status, 401);
});

test('rotas gerais e cabeçalhos', async () => {
  const health = await api('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.headers.get('x-powered-by'), null);
  assert.equal((await api('/api/nao-existe')).status, 404);
});

// Fica em último: esgota o limite de tentativas falhadas deste IP
test('limite de tentativas de login', async () => {
  let status;
  for (let i = 0; i < 25 && status !== 429; i++) {
    status = (await api('/api/auth/login', { body: { email: 'ninguem@example.com', password: 'errada' } })).status;
  }
  assert.equal(status, 429);
});
