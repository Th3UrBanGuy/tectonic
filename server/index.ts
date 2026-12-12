import { app } from './app.js';
import { closeDbPool } from './db.js';

const PORT = Number(process.env.API_PORT || process.env.PORT || 3002);

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`[tectonic-api] Listening on http://localhost:${PORT}`);
});

const shutdown = async () => {
  server.close(async () => {
    await closeDbPool();
    process.exit(0);
  });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
