/**
 * app.js – Configurazione Express pura (senza avvio server)
 * Separato da server.js per consentire l'uso con Supertest nei test
 */

require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const helmet  = require('helmet');
const morgan  = require('morgan');

const app = express();

// ---- Middleware ----
app.use(helmet());
app.use(
  cors({
    origin:      process.env.CORS_ORIGIN || '*',
    credentials: true
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
// Silenzia i log HTTP in modalità test
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// ---- Routes ----
app.use('/api/auth',         require('./routes/auth'));
app.use('/api/transactions', require('./routes/transactions'));
app.use('/api/tags',         require('./routes/tags'));

// ---- Health check ----
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// ---- 404 handler ----
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// ---- Error handler ----
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error'
  });
});

module.exports = app;
