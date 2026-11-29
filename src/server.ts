import { createApp } from './app.js';
import { env } from './config/env.js';
import { pool } from './db/index.js';

const app = createApp();

const server = app.listen(env.PORT, () => {
  console.log(`Nido API escuchando en http://localhost:${env.PORT}`);
});

async function shutdown(signal: string) {
  console.log(`Recibida señal ${signal}, cerrando servidor...`);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
