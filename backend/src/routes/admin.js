import { Router } from 'express';
import { deleteOrder, hydrateOrder, updateOrderStatus } from './orders.js';
import { createProductsRouter } from './products.js';

export function createAdminRouter(db) {
  const router = Router();

  router.get('/stats', (_req, res) => {
    const productStats = db
      .prepare(
        `SELECT
          COUNT(*) AS totalProducts,
          COALESCE(SUM(stock), 0) AS totalStock,
          COALESCE(SUM(CASE WHEN stock <= 5 THEN 1 ELSE 0 END), 0) AS lowStockCount
         FROM products`
      )
      .get();

    const orderStats = db
      .prepare(
        `SELECT
          COUNT(*) AS totalOrders,
          COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_amount ELSE 0 END), 0) AS totalRevenue,
          COALESCE(SUM(CASE WHEN status IN ('pending', 'confirmed', 'processing') THEN 1 ELSE 0 END), 0) AS activeOrders
         FROM orders`
      )
      .get();

    res.json({
      totalProducts: productStats.totalProducts,
      totalStock: productStats.totalStock,
      lowStockCount: productStats.lowStockCount,
      totalOrders: orderStats.totalOrders,
      totalRevenue: orderStats.totalRevenue,
      activeOrders: orderStats.activeOrders,
    });
  });

  router.get('/orders', (_req, res) => {
    const orders = db.prepare('SELECT * FROM orders ORDER BY id DESC').all();
    res.json(orders.map((order) => hydrateOrder(db, order)));
  });

  router.patch('/orders/:id/status', (req, res) => updateOrderStatus(db, req, res));
  router.delete('/orders/:id', (req, res) => deleteOrder(db, req, res));

  router.use('/products', createProductsRouter(db));

  return router;
}

