/**
 * Test: Health check endpoint
 * Verifica che il server risponda correttamente su GET /health
 */

const request = require('supertest');
const app     = require('../src/app');

describe('Health Check', () => {
  it('GET /health → 200 con status OK', async () => {
    const res = await request(app).get('/health');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('status', 'OK');
    expect(res.body).toHaveProperty('timestamp');
  });

  it('GET /rotta-inesistente → 404', async () => {
    const res = await request(app).get('/rotta-che-non-esiste');
    expect(res.statusCode).toBe(404);
    expect(res.body).toHaveProperty('success', false);
  });
});
