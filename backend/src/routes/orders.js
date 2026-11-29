import { Router } from 'express';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_STATUSES = new Set([
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
]);

function getSessionId(req) {
  const raw = req.header('x-session-id');
  return raw && raw.trim() ? raw.trim() : 'default';
}

export function hydrateOrder(db, order) {
  const items = db
    .prepare(
      `SELECT
        id,
        product_id AS productId,
        product_name AS name,
        product_category AS category,
        product_image AS image,
        unit_price AS price,
        quantity
      FROM order_items
      WHERE order_id = ?
      ORDER BY id ASC`
    )
    .all(order.id);

  return {
    ...order,
    items,
  };
}

export function updateOrderStatus(db, req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid order ID' });
  }

  const { status } = req.body || {};
  if (typeof status !== 'string' || !ALLOWED_STATUSES.has(status.trim().toLowerCase())) {
    return res.status(400).json({
      error: `Status must be one of: ${Array.from(ALLOWED_STATUSES).join(', ')}`,
    });
  }

  const normalizedStatus = status.trim().toLowerCase();
  const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Order not found' });
  }

  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(normalizedStatus, id);
  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  return res.json(hydrateOrder(db, updated));
}

export function deleteOrder(db, req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid order ID' });
  }

  const result = db.prepare('DELETE FROM orders WHERE id = ?').run(id);
  if (result.changes === 0) {
    return res.status(404).json({ error: 'Order not found' });
  }

  return res.json({ deleted: true, id });
}

export function createOrdersRouter(db) {
  const router = Router();

  router.get('/', (req, res) => {
    const sessionId = getSessionId(req);
    const showAll = req.query.all === 'true';

    const orders = showAll
      ? db.prepare('SELECT * FROM orders ORDER BY id DESC').all()
      : db.prepare('SELECT * FROM orders WHERE session_id = ? ORDER BY id DESC').all(sessionId);

    res.json(orders.map((order) => hydrateOrder(db, order)));
  });

  router.get('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid order ID' });
    }

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json(hydrateOrder(db, order));
  });

  router.post('/', (req, res) => {
    const sessionId = getSessionId(req);
    const {
      customerName = 'Guest Customer',
      customerEmail,
      email,
      mail,
      shippingAddress = '',
      items: requestedItems,
    } = req.body || {};

    const rawEmail = customerEmail ?? email ?? mail;
    if (typeof rawEmail !== 'string' || !rawEmail.trim()) {
      return res.status(400).json({ error: 'Customer email is required' });
    }
    const cleanEmail = rawEmail.trim();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please provide a valid email address' });
    }

    const createOrderTx = db.transaction(() => {
      let lineItems = [];

      if (Array.isArray(requestedItems) && requestedItems.length > 0) {
        const findProduct = db.prepare('SELECT * FROM products WHERE id = ?');
        for (const entry of requestedItems) {
          const productId = Number(entry.productId ?? entry.id);
          const quantity = Number(entry.quantity);
          if (!Number.isInteger(productId) || productId <= 0) {
            throw Object.assign(new Error('Invalid productId in order items'), { status: 400 });
          }
          if (!Number.isInteger(quantity) || quantity <= 0) {
            throw Object.assign(new Error('Quantity must be a positive integer'), { status: 400 });
          }
          const product = findProduct.get(productId);
          if (!product) {
            throw Object.assign(new Error(`Product #${productId} not found`), { status: 404 });
          }
          lineItems.push({ product, quantity });
        }
      } else {
        const cartRows = db
          .prepare(
            `SELECT p.*, c.quantity
             FROM cart_items c
             INNER JOIN products p ON p.id = c.product_id
             WHERE c.session_id = ?`
          )
          .all(sessionId);

        lineItems = cartRows.map((row) => ({
          product: {
            id: row.id,
            name: row.name,
            category: row.category,
            price: row.price,
            image: row.image,
            stock: row.stock,
          },
          quantity: row.quantity,
        }));
      }

      if (lineItems.length === 0) {
        throw Object.assign(new Error('Cannot create an order with an empty cart'), { status: 400 });
      }

      let totalAmount = 0;
      for (const { product, quantity } of lineItems) {
        if (product.stock < quantity) {
          throw Object.assign(
            new Error(`Insufficient stock for ${product.name} (available: ${product.stock})`),
            { status: 400 }
          );
        }
        totalAmount += product.price * quantity;
      }

      const cleanName = String(customerName || '').trim() || 'Guest Customer';
      const cleanAddress = String(shippingAddress || '').trim();

      const orderResult = db
        .prepare(
          `INSERT INTO orders (session_id, customer_name, customer_email, shipping_address, total_amount, status)
           VALUES (?, ?, ?, ?, ?, 'confirmed')`
        )
        .run(sessionId, cleanName, cleanEmail, cleanAddress, totalAmount);

      const orderId = orderResult.lastInsertRowid;

      const insertOrderItem = db.prepare(
        `INSERT INTO order_items (order_id, product_id, product_name, product_category, product_image, unit_price, quantity)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      );
      const decrementStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?');

      for (const { product, quantity } of lineItems) {
        insertOrderItem.run(
          orderId,
          product.id,
          product.name,
          product.category,
          product.image,
          product.price,
          quantity
        );
        decrementStock.run(quantity, product.id);
      }

      db.prepare('DELETE FROM cart_items WHERE session_id = ?').run(sessionId);

      const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
      return hydrateOrder(db, order);
    });

    try {
      const createdOrder = createOrderTx();
      res.status(201).json(createdOrder);
    } catch (err) {
      const status = err.status || 500;
      res.status(status).json({ error: err.message || 'Failed to create order' });
    }
  });

  router.patch('/:id/status', (req, res) => updateOrderStatus(db, req, res));

  router.delete('/:id', (req, res) => deleteOrder(db, req, res));

  return router;
}
