import type { Request, Response } from 'express';
import { getAuth } from '../../shared/http/request-context.js';
import {
  loginSchema,
  logoutSchema,
  refreshSchema,
  registerSchema,
  updateHouseholdIncomesSchema,
} from './auth.schema.js';
import { authService } from './auth.service.js';

export const authController = {
  async register(req: Request, res: Response): Promise<void> {
    const payload = registerSchema.parse(req.body);
    res.status(201).json(await authService.register(payload));
  },

  async login(req: Request, res: Response): Promise<void> {
    const payload = loginSchema.parse(req.body);
    res.status(200).json(await authService.login(payload));
  },

  async refresh(req: Request, res: Response): Promise<void> {
    const payload = refreshSchema.parse(req.body);
    res.status(200).json(await authService.refresh(payload));
  },

  async logout(req: Request, res: Response): Promise<void> {
    const payload = logoutSchema.parse(req.body ?? {});
    await authService.logout(payload);
    res.status(204).send();
  },

  async me(req: Request, res: Response): Promise<void> {
    const { userId } = getAuth(req);
    res.status(200).json(await authService.getSession(userId));
  },

  async updateHouseholdIncomes(req: Request, res: Response): Promise<void> {
    const { householdId, userId } = getAuth(req);
    const payload = updateHouseholdIncomesSchema.parse(req.body);
    res.status(200).json(await authService.updateHouseholdIncomes(householdId, userId, payload));
  },
};
