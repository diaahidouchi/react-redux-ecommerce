import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app.js';

let server;
let baseUrl;
let app;

async function request(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'x-session-id': 'test-session',
      ...(options.headers || {}),
    },
  });
  const body = await res.json();
  return { status: res.status, body };
}

describe('DiaaStore Backend API (Node.js + SQLite)', () => {
  let product1Id;
  let product2Id;

  before(async () => {
    app = createApp(':memory:');
    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });

    const p1 = await request('/api/products', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Wireless Headphones',
        category: 'Audio',
        price: 8500,
        image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&q=80',
        stock: 25,
      }),
    });
    product1Id = p1.body.id;

    const p2 = await request('/api/products', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Mechanical Keyboard',
        category: 'Accessories',
        price: 7900,
        image: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=400&q=80',
        stock: 18,
      }),
    });
    product2Id = p2.body.id;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    app.locals.db.close();
  });

  it('GET /api/health returns ok and database connected', async () => {
    const { status, body } = await request('/api/health');
    assert.equal(status, 200);
    assert.equal(body.status, 'ok');
    assert.equal(body.database, 'connected');
  });

  it('GET /api/products returns stored products and supports category/search filtering', async () => {
    const all = await request('/api/products');
    assert.equal(all.status, 200);
    assert.equal(all.body.length, 2);

    const audio = await request('/api/products?category=Audio');
    assert.equal(audio.status, 200);
    assert.equal(audio.body.length, 1);

    const search = await request('/api/products?search=Keyboard');
    assert.equal(search.status, 200);
    assert.equal(search.body.length, 1);
    assert.equal(search.body[0].name, 'Mechanical Keyboard');
  });

  it('GET /api/categories returns distinct categories starting with All', async () => {
    const { status, body } = await request('/api/categories');
    assert.equal(status, 200);
    assert.deepEqual(body, ['All', 'Audio', 'Accessories']);
  });

  it('POST/PUT/DELETE /api/products manages products in SQLite', async () => {
    const created = await request('/api/products', {
      method: 'POST',
      body: JSON.stringify({
        name: 'USB-C Hub',
        category: 'Accessories',
        price: 3200,
        image: 'https://example.com/hub.jpg',
        stock: 10,
      }),
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.name, 'USB-C Hub');

    const updated = await request(`/api/products/${created.body.id}`, {
      method: 'PUT',
      body: JSON.stringify({ price: 3500 }),
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.price, 3500);

    const deleted = await request(`/api/products/${created.body.id}`, {
      method: 'DELETE',
    });
    assert.equal(deleted.status, 200);
    assert.equal(deleted.body.deleted, true);
  });

  it('Cart lifecycle persists items, updates quantities, and clears cart', async () => {
    let res = await request('/api/cart', {
      method: 'POST',
      body: JSON.stringify({ productId: product1Id, quantity: 1 }),
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.totalCount, 1);
    assert.equal(res.body.totalAmount, 8500);

    res = await request(`/api/cart/${product1Id}`, {
      method: 'PATCH',
      body: JSON.stringify({ action: 'increase' }),
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.totalCount, 2);
    assert.equal(res.body.totalAmount, 17000);

    res = await request(`/api/cart/${product1Id}`, {
      method: 'PATCH',
      body: JSON.stringify({ action: 'decrease' }),
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.totalCount, 1);

    res = await request('/api/cart', { method: 'DELETE' });
    assert.equal(res.status, 200);
    assert.equal(res.body.items.length, 0);
  });

  it('POST /api/orders requires valid email format', async () => {
    const missingEmail = await request('/api/orders', {
      method: 'POST',
      body: JSON.stringify({
        customerName: 'Dhiaeddine',
        items: [{ productId: product1Id, quantity: 1 }],
      }),
    });
    assert.equal(missingEmail.status, 400);

    const invalidEmail = await request('/api/orders', {
      method: 'POST',
      body: JSON.stringify({
        customerName: 'Dhiaeddine',
        customerEmail: 'dkdz',
        items: [{ productId: product1Id, quantity: 1 }],
      }),
    });
    assert.equal(invalidEmail.status, 400);
  });

  it('POST /api/orders creates order in transaction, decrements stock, supports admin status update & stats', async () => {
    await request('/api/cart', {
      method: 'POST',
      body: JSON.stringify({ productId: product2Id, quantity: 2 }),
    });

    const orderRes = await request('/api/orders', {
      method: 'POST',
      body: JSON.stringify({
        customerName: 'Dhiaeddine',
        customerEmail: 'test@example.com',
        shippingAddress: 'Algiers, Algeria',
      }),
    });
    assert.equal(orderRes.status, 201);
    assert.equal(orderRes.body.customer_name, 'Dhiaeddine');
    assert.equal(orderRes.body.customer_email, 'test@example.com');
    assert.equal(orderRes.body.total_amount, 15800);
    assert.equal(orderRes.body.items.length, 1);
    assert.equal(orderRes.body.items[0].quantity, 2);

    const cartAfter = await request('/api/cart');
    assert.equal(cartAfter.body.items.length, 0);

    const product2 = await request(`/api/products/${product2Id}`);
    assert.equal(product2.body.stock, 16);

    const statusRes = await request(`/api/admin/orders/${orderRes.body.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'shipped' }),
    });
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.body.status, 'shipped');

    const adminProducts = await request('/api/admin/products');
    assert.equal(adminProducts.status, 200);
    assert.equal(adminProducts.body.length, 2);

    const statsRes = await request('/api/admin/stats');
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.body.totalProducts, 2);
    assert.equal(statsRes.body.totalOrders, 1);
    assert.equal(statsRes.body.totalRevenue, 15800);

    const ordersList = await request('/api/admin/orders');
    assert.equal(ordersList.status, 200);
    assert.equal(ordersList.body.length, 1);
    assert.equal(ordersList.body[0].id, orderRes.body.id);
    assert.equal(ordersList.body[0].status, 'shipped');

    const delOrder = await request(`/api/admin/orders/${orderRes.body.id}`, {
      method: 'DELETE',
    });
    assert.equal(delOrder.status, 200);
    assert.equal(delOrder.body.deleted, true);
  });
});
