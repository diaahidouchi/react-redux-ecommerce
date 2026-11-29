import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { initDatabase } from './db/database.js';
import { createAdminRouter } from './routes/admin.js';
import { createCartRouter } from './routes/cart.js';
import { createOrdersRouter } from './routes/orders.js';
import { createProductsRouter } from './routes/products.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp(dbPath) {
  const db = initDatabase(dbPath);
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    const { ok } = db.prepare('SELECT 1 AS ok').get();
    res.json({ status: 'ok', database: ok === 1 ? 'connected' : 'error' });
  });

  app.get('/api/categories', (_req, res) => {
    const rows = db.prepare('SELECT DISTINCT category FROM products ORDER BY id ASC').all();
    res.json(['All', ...rows.map((r) => r.category)]);
  });

  app.use('/api/products', createProductsRouter(db));
  app.use('/api/cart', createCartRouter(db));
  app.use('/api/orders', createOrdersRouter(db));
  app.use('/api/admin', createAdminRouter(db));

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  const distPath = path.resolve(__dirname, '../../dist');
  if (fs.existsSync(path.join(distPath, 'index.html'))) {
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(err.status || 500).json({
      error: err.message || 'Internal server error',
    });
  });

  app.locals.db = db;
  return app;
}
