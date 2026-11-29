import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { expensesRouter } from './modules/expenses/expenses.routes.js';
import { errorHandler } from './shared/middleware/error-handler.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((item) => item.trim()),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'nido-backend' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/expenses', expensesRouter);

  app.use(errorHandler);

  return app;
}
