import type { Request, Response } from 'express';
import { getAuth, getIdParam } from '../../shared/http/request-context.js';
import { createSavingsMovementSchema, savingsMovementIdSchema } from './savings.schema.js';
import { savingsService } from './savings.service.js';

export const savingsController = {
  async overview(req: Request, res: Response): Promise<void> {
    const { householdId } = getAuth(req);
    res.status(200).json(await savingsService.overview(householdId));
  },

  async create(req: Request, res: Response): Promise<void> {
    const { householdId, userId } = getAuth(req);
    const payload = createSavingsMovementSchema.parse(req.body);
    res.status(201).json({ movement: await savingsService.create(householdId, userId, payload) });
  },

  async remove(req: Request, res: Response): Promise<void> {
    const { householdId } = getAuth(req);
    await savingsService.remove(householdId, savingsMovementIdSchema.parse(getIdParam(req)));
    res.status(204).send();
  },
};
