import { Router } from 'express';

function getSessionId(req) {
  const raw = req.header('x-session-id');
  return raw && raw.trim() ? raw.trim() : 'default';
}

export function buildCartPayload(db, sessionId) {
  const items = db
    .prepare(
      `SELECT
        p.id,
        p.name,
        p.category,
        p.price,
        p.image,
        p.stock,
        c.quantity
      FROM cart_items c
      INNER JOIN products p ON p.id = c.product_id
      WHERE c.session_id = ?
      ORDER BY c.id ASC`
    )
    .all(sessionId);

  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return {
    items,
    totalCount,
    totalAmount,
  };
}

export function createCartRouter(db) {
  const router = Router();

  router.get('/', (req, res) => {
    const sessionId = getSessionId(req);
    res.json(buildCartPayload(db, sessionId));
  });

  router.post('/', (req, res) => {
    const sessionId = getSessionId(req);
    const { productId, quantity = 1 } = req.body || {};

    const parsedProductId = Number(productId);
    const parsedQuantity = Number(quantity);

    if (!Number.isInteger(parsedProductId) || parsedProductId <= 0) {
      return res.status(400).json({ error: 'Valid productId is required' });
    }
    if (!Number.isInteger(parsedQuantity) || parsedQuantity <= 0) {
      return res.status(400).json({ error: 'Quantity must be a positive integer' });
    }

    const product = db.prepare('SELECT id, stock FROM products WHERE id = ?').get(parsedProductId);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const existing = db
      .prepare('SELECT quantity FROM cart_items WHERE session_id = ? AND product_id = ?')
      .get(sessionId, parsedProductId);
    const nextQty = (existing ? existing.quantity : 0) + parsedQuantity;

    if (nextQty > product.stock) {
      return res.status(400).json({ error: `Only ${product.stock} unit(s) available in stock` });
    }

    db.prepare(
      `INSERT INTO cart_items (session_id, product_id, quantity)
       VALUES (?, ?, ?)
       ON CONFLICT(session_id, product_id)
       DO UPDATE SET quantity = quantity + excluded.quantity`
    ).run(sessionId, parsedProductId, parsedQuantity);

    res.status(201).json(buildCartPayload(db, sessionId));
  });

  router.patch('/:productId', (req, res) => {
    const sessionId = getSessionId(req);
    const productId = Number(req.params.productId);

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ error: 'Invalid product ID' });
    }

    const product = db.prepare('SELECT id, stock FROM products WHERE id = ?').get(productId);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const existing = db
      .prepare('SELECT id, quantity FROM cart_items WHERE session_id = ? AND product_id = ?')
      .get(sessionId, productId);

    const { action, quantity } = req.body || {};

    if (action === 'increase') {
      const nextQty = (existing ? existing.quantity : 0) + 1;
      if (nextQty > product.stock) {
        return res.status(400).json({ error: `Only ${product.stock} unit(s) available in stock` });
      }
      if (existing) {
        db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(nextQty, existing.id);
      } else {
        db.prepare('INSERT INTO cart_items (session_id, product_id, quantity) VALUES (?, ?, 1)').run(
          sessionId,
          productId
        );
      }
      return res.json(buildCartPayload(db, sessionId));
    }

    if (action === 'decrease') {
      if (!existing) {
        return res.status(404).json({ error: 'Item not found in cart' });
      }
      if (existing.quantity > 1) {
        db.prepare('UPDATE cart_items SET quantity = quantity - 1 WHERE id = ?').run(existing.id);
      } else {
        db.prepare('DELETE FROM cart_items WHERE id = ?').run(existing.id);
      }
      return res.json(buildCartPayload(db, sessionId));
    }

    if (quantity !== undefined) {
      const parsedQuantity = Number(quantity);
      if (!Number.isInteger(parsedQuantity)) {
        return res.status(400).json({ error: 'Quantity must be an integer' });
      }
      if (parsedQuantity <= 0) {
        db.prepare('DELETE FROM cart_items WHERE session_id = ? AND product_id = ?').run(
          sessionId,
          productId
        );
      } else {
        if (parsedQuantity > product.stock) {
          return res.status(400).json({ error: `Only ${product.stock} unit(s) available in stock` });
        }
        db.prepare(
          `INSERT INTO cart_items (session_id, product_id, quantity)
           VALUES (?, ?, ?)
           ON CONFLICT(session_id, product_id)
           DO UPDATE SET quantity = excluded.quantity`
        ).run(sessionId, productId, parsedQuantity);
      }
      return res.json(buildCartPayload(db, sessionId));
    }

    return res.status(400).json({ error: 'Provide either action ("increase" | "decrease") or quantity' });
  });

  router.delete('/:productId', (req, res) => {
    const sessionId = getSessionId(req);
    const productId = Number(req.params.productId);

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ error: 'Invalid product ID' });
    }

    db.prepare('DELETE FROM cart_items WHERE session_id = ? AND product_id = ?').run(
      sessionId,
      productId
    );

    res.json(buildCartPayload(db, sessionId));
  });

  router.delete('/', (req, res) => {
    const sessionId = getSessionId(req);
    db.prepare('DELETE FROM cart_items WHERE session_id = ?').run(sessionId);
    res.json(buildCartPayload(db, sessionId));
  });

  return router;
}

