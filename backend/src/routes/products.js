import { Router } from 'express';

export function createProductsRouter(db) {
  const router = Router();

  router.get('/', (req, res) => {
    const { category, search } = req.query;

    const conditions = [];
    const params = [];

    if (category && category !== 'All') {
      conditions.push('LOWER(category) = LOWER(?)');
      params.push(String(category).trim());
    }

    if (search && String(search).trim() !== '') {
      conditions.push('(LOWER(name) LIKE LOWER(?) OR LOWER(category) LIKE LOWER(?))');
      const term = `%${String(search).trim()}%`;
      params.push(term, term);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const products = db
      .prepare(`SELECT id, name, category, price, image, stock, created_at FROM products ${whereClause} ORDER BY id ASC`)
      .all(...params);

    res.json(products);
  });

  router.get('/categories', (_req, res) => {
    const rows = db.prepare('SELECT DISTINCT category FROM products ORDER BY id ASC').all();
    res.json(['All', ...rows.map((r) => r.category)]);
  });

  router.get('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid product ID' });
    }

    const product = db
      .prepare('SELECT id, name, category, price, image, stock, created_at FROM products WHERE id = ?')
      .get(id);

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json(product);
  });

  router.post('/', (req, res) => {
    const { name, category, price, image, stock = 50 } = req.body || {};

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'Product name is required' });
    }
    if (!category || typeof category !== 'string' || !category.trim()) {
      return res.status(400).json({ error: 'Product category is required' });
    }
    const parsedPrice = Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      return res.status(400).json({ error: 'Valid non-negative price is required' });
    }
    if (!image || typeof image !== 'string' || !image.trim()) {
      return res.status(400).json({ error: 'Product image URL is required' });
    }
    const parsedStock = Number(stock);
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      return res.status(400).json({ error: 'Stock must be a non-negative integer' });
    }

    const result = db
      .prepare('INSERT INTO products (name, category, price, image, stock) VALUES (?, ?, ?, ?, ?)')
      .run(name.trim(), category.trim(), parsedPrice, image.trim(), parsedStock);

    const created = db
      .prepare('SELECT id, name, category, price, image, stock, created_at FROM products WHERE id = ?')
      .get(result.lastInsertRowid);

    res.status(201).json(created);
  });

  router.put('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid product ID' });
    }

    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const {
      name = existing.name,
      category = existing.category,
      price = existing.price,
      image = existing.image,
      stock = existing.stock,
    } = req.body || {};

    const parsedPrice = Number(price);
    const parsedStock = Number(stock);

    if (!String(name).trim() || !String(category).trim() || !String(image).trim()) {
      return res.status(400).json({ error: 'Name, category, and image must be non-empty' });
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      return res.status(400).json({ error: 'Price must be a non-negative number' });
    }
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      return res.status(400).json({ error: 'Stock must be a non-negative integer' });
    }

    db.prepare(
      'UPDATE products SET name = ?, category = ?, price = ?, image = ?, stock = ? WHERE id = ?'
    ).run(String(name).trim(), String(category).trim(), parsedPrice, String(image).trim(), parsedStock, id);

    const updated = db
      .prepare('SELECT id, name, category, price, image, stock, created_at FROM products WHERE id = ?')
      .get(id);

    res.json(updated);
  });

  router.delete('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid product ID' });
    }

    const result = db.prepare('DELETE FROM products WHERE id = ?').run(id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json({ deleted: true, id });
  });

  return router;
}

