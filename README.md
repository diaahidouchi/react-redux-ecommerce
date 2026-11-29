# DiaaStore — React + Redux + Node.js + SQLite E-Commerce

Full-stack e-commerce web application built with React, Redux Toolkit, Vite, Node.js (Express), and SQLite (`better-sqlite3`).

## Project Structure

- `src/` — React + Redux Toolkit frontend
- `backend/` — Node.js + Express REST API and SQLite database (`backend/data/ecommerce.db`)
- `scripts/dev.mjs` — Runs both frontend and backend together in development

## Running the App

1. Install dependencies (if not already installed):
   ```bash
   npm install
   npm --prefix backend install
   ```

2. Run both backend and frontend concurrently:
   ```bash
   npm run dev:all
   ```
   Or run them separately:
   ```bash
   npm run server:dev   # Backend API on http://localhost:5000
   npm run dev          # Frontend Vite dev server on http://localhost:5173
   ```

## API Endpoints

- `GET /api/health` — Health & database status
- `GET /api/products` — List products (`?category=...&search=...`)
- `GET /api/products/:id` — Get single product
- `POST /api/products` — Create product
- `PUT /api/products/:id` — Update product
- `DELETE /api/products/:id` — Delete product
- `GET /api/categories` — List product categories
- `GET /api/cart` — Get session cart
- `POST /api/cart` — Add item to cart
- `PATCH /api/cart/:productId` — Update item quantity
- `DELETE /api/cart/:productId` — Remove item from cart
- `DELETE /api/cart` — Clear cart
- `GET /api/orders` — List orders
- `POST /api/orders` — Checkout and create order

## Testing & Verification

```bash
npm run test:backend
npm run lint
npm run build
```
