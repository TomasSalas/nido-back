import type { Request, Response } from 'express';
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
    const result = await authService.register(payload);
    res.status(201).json(result);
  },

  async login(req: Request, res: Response): Promise<void> {
    const payload = loginSchema.parse(req.body);
    const result = await authService.login(payload);
    res.status(200).json(result);
  },

  async refresh(req: Request, res: Response): Promise<void> {
    const payload = refreshSchema.parse(req.body);
    const result = await authService.refresh(payload);
    res.status(200).json(result);
  },

  async logout(req: Request, res: Response): Promise<void> {
    const payload = logoutSchema.parse(req.body ?? {});
    await authService.logout(payload);
    res.status(204).send();
  },

  async me(req: Request, res: Response): Promise<void> {
    const result = await authService.getSession(req.auth!.userId);
    res.status(200).json(result);
  },

  async updateHouseholdIncomes(req: Request, res: Response): Promise<void> {
    const payload = updateHouseholdIncomesSchema.parse(req.body);
    const result = await authService.updateHouseholdIncomes(
      req.auth!.householdId,
      req.auth!.userId,
      payload,
    );
    res.status(200).json(result);
  },
};
