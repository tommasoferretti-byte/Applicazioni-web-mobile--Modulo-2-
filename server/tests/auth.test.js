/**
 * Test: Autenticazione (register / login / me / logout)
 * Usa SQLite in-memory (NODE_ENV=test, vedi config/database.js)
 */

const request  = require('supertest');
const app      = require('../src/app');
const { sequelize } = require('../src/models');

// Prima di tutti i test: sincronizza il DB in-memory
beforeAll(async () => {
  await sequelize.sync({ force: true });
});

// Dopo tutti i test: chiudi la connessione
afterAll(async () => {
  await sequelize.close();
});

// ----------------------------------------------------------------
// Helper
// ----------------------------------------------------------------
const BASE = '/api/auth';
const testUser = {
  email:    'test@jbudget.it',
  password: 'password123',
  name:     'Test User'
};

// ----------------------------------------------------------------
// REGISTRAZIONE
// ----------------------------------------------------------------
describe('POST /api/auth/register', () => {
  it('registra un nuovo utente con dati validi', async () => {
    const res = await request(app).post(`${BASE}/register`).send(testUser);
    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('token');
    expect(res.body.data).toHaveProperty('refreshToken');
    expect(res.body.data.user).toHaveProperty('email', testUser.email);
    expect(res.body.data.user).not.toHaveProperty('password');
  });

  it('restituisce 400 se email già in uso', async () => {
    const res = await request(app).post(`${BASE}/register`).send(testUser);
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('restituisce 400 se email non valida', async () => {
    const res = await request(app).post(`${BASE}/register`).send({
      ...testUser,
      email: 'non-una-email'
    });
    expect(res.statusCode).toBe(400);
  });

  it('restituisce 400 se password troppo corta', async () => {
    const res = await request(app).post(`${BASE}/register`).send({
      email:    'altro@jbudget.it',
      password: '123',
      name:     'Altro User'
    });
    expect(res.statusCode).toBe(400);
  });
});

// ----------------------------------------------------------------
// LOGIN
// ----------------------------------------------------------------
describe('POST /api/auth/login', () => {
  let token;

  it('effettua login con credenziali corrette', async () => {
    const res = await request(app).post(`${BASE}/login`).send({
      email:    testUser.email,
      password: testUser.password
    });
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('token');
    token = res.body.data.token;
  });

  it('restituisce 401 con password errata', async () => {
    const res = await request(app).post(`${BASE}/login`).send({
      email:    testUser.email,
      password: 'passwordsbagliata'
    });
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('restituisce 401 con email inesistente', async () => {
    const res = await request(app).post(`${BASE}/login`).send({
      email:    'nonesiste@jbudget.it',
      password: 'password123'
    });
    expect(res.statusCode).toBe(401);
  });
});

// ----------------------------------------------------------------
// GET ME (rotta protetta)
// ----------------------------------------------------------------
describe('GET /api/auth/me', () => {
  let token;

  beforeAll(async () => {
    const res = await request(app).post(`${BASE}/login`).send({
      email:    testUser.email,
      password: testUser.password
    });
    token = res.body.data.token;
  });

  it('restituisce i dati utente con token valido', async () => {
    const res = await request(app)
      .get(`${BASE}/me`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveProperty('email', testUser.email);
  });

  it('restituisce 401 senza token', async () => {
    const res = await request(app).get(`${BASE}/me`);
    expect(res.statusCode).toBe(401);
  });

  it('restituisce 401 con token non valido', async () => {
    const res = await request(app)
      .get(`${BASE}/me`)
      .set('Authorization', 'Bearer token_inventato');
    expect(res.statusCode).toBe(401);
  });
});
