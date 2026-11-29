import { Router } from 'express';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authController } from './auth.controller.js';

export const authRouter = Router();

authRouter.post('/register', authController.register);
authRouter.post('/login', authController.login);
authRouter.post('/refresh', authController.refresh);
authRouter.post('/logout', authController.logout);
authRouter.get('/me', authenticate, authController.me);
authRouter.patch('/household/incomes', authenticate, authController.updateHouseholdIncomes);
