import cors from 'cors';
import express from 'express';
import { corsOrigins } from './config/env.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { expensesRouter } from './modules/expenses/expenses.routes.js';
import { savingsRouter } from './modules/savings/savings.routes.js';
import { errorHandler } from './shared/middleware/error-handler.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: corsOrigins,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'nido-backend' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/expenses', expensesRouter);
  app.use('/api/savings', savingsRouter);

  app.use(errorHandler);

  return app;
}
