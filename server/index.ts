// Default to production when this entrypoint is started directly (npm start).
// Must be set before app.ts is evaluated, so import it dynamically.
process.env.NODE_ENV ||= 'production';

const { app } = await import('./app.js');
const { closeDbPool } = await import('./db.js');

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
