/**
 * Test: Transazioni (CRUD)
 * Usa SQLite in-memory (NODE_ENV=test)
 */

const request  = require('supertest');
const app      = require('../src/app');
const { sequelize } = require('../src/models');

let token;
let createdId;

const testUser = {
  email:    'tx@jbudget.it',
  password: 'password123',
  name:     'TX User'
};

const validTx = {
  amount:      100.50,
  type:        'INCOME',
  date:        '2024-01-15',
  description: 'Stipendio Gennaio',
  tagIds:      []
};

beforeAll(async () => {
  await sequelize.sync({ force: true });

  // Registra l'utente e ottieni il token
  const res = await request(app)
    .post('/api/auth/register')
    .send(testUser);
  token = res.body.data.token;
});

afterAll(async () => {
  await sequelize.close();
});

// ----------------------------------------------------------------
// CREAZIONE
// ----------------------------------------------------------------
describe('POST /api/transactions', () => {
  it('crea una transazione valida', async () => {
    const res = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${token}`)
      .send(validTx);
    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('id');
    expect(Number(res.body.data.amount)).toBeCloseTo(100.50);
    createdId = res.body.data.id;
  });

  it('restituisce 400 con amount negativo', async () => {
    const res = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validTx, amount: -10 });
    expect(res.statusCode).toBe(400);
  });

  it('restituisce 400 con tipo non valido', async () => {
    const res = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validTx, type: 'TIPO_SBAGLIATO' });
    expect(res.statusCode).toBe(400);
  });

  it('restituisce 401 senza autenticazione', async () => {
    const res = await request(app)
      .post('/api/transactions')
      .send(validTx);
    expect(res.statusCode).toBe(401);
  });
});

// ----------------------------------------------------------------
// LETTURA
// ----------------------------------------------------------------
describe('GET /api/transactions', () => {
  it('restituisce la lista delle transazioni', async () => {
    const res = await request(app)
      .get('/api/transactions')
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it('restituisce una transazione per ID', async () => {
    const res = await request(app)
      .get(`/api/transactions/${createdId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveProperty('id', createdId);
  });

  it('restituisce 404 per ID inesistente', async () => {
    const res = await request(app)
      .get('/api/transactions/99999999')
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(404);
  });
});

// ----------------------------------------------------------------
// STATISTICHE
// ----------------------------------------------------------------
describe('GET /api/transactions/stats', () => {
  it('restituisce le statistiche', async () => {
    const res = await request(app)
      .get('/api/transactions/stats')
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

// ----------------------------------------------------------------
// AGGIORNAMENTO
// ----------------------------------------------------------------
describe('PUT /api/transactions/:id', () => {
  it('aggiorna una transazione esistente', async () => {
    const res = await request(app)
      .put(`/api/transactions/${createdId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validTx, description: 'Stipendio Modificato', amount: 200 });
    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveProperty('description', 'Stipendio Modificato');
  });
});

// ----------------------------------------------------------------
// ELIMINAZIONE
// ----------------------------------------------------------------
describe('DELETE /api/transactions/:id', () => {
  it('elimina una transazione esistente', async () => {
    const res = await request(app)
      .delete(`/api/transactions/${createdId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('restituisce 404 per transazione già eliminata', async () => {
    const res = await request(app)
      .delete(`/api/transactions/${createdId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toBe(404);
  });
});
