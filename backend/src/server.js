import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 5000;
const app = createApp();

const server = app.listen(PORT, () => {
  console.log(`DiaaStore backend server running at http://localhost:${PORT}`);
});

function shutdown() {
  server.close(() => {
    if (app.locals.db) {
      app.locals.db.close();
    }
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

