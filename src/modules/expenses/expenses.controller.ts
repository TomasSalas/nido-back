import type { Request, Response } from 'express';
import { getAuth, getIdParam } from '../../shared/http/request-context.js';
import {
  copyPreviousMonthSchema,
  createExpenseSchema,
  periodQuerySchema,
  updateExpenseSchema,
} from './expenses.schema.js';
import { expensesService } from './expenses.service.js';

export const expensesController = {
  async list(req: Request, res: Response): Promise<void> {
    const { householdId } = getAuth(req);
    const { year, month } = periodQuerySchema.parse(req.query);
    res.status(200).json(await expensesService.listPeriod(householdId, year, month));
  },

  async create(req: Request, res: Response): Promise<void> {
    const { householdId, userId } = getAuth(req);
    const payload = createExpenseSchema.parse(req.body);
    const expense = await expensesService.create(householdId, userId, payload);
    res.status(201).json({ expense });
  },

  async update(req: Request, res: Response): Promise<void> {
    const { householdId } = getAuth(req);
    const id = getIdParam(req);
    const payload = updateExpenseSchema.parse(req.body);
    const expense = await expensesService.update(householdId, id, payload);
    res.status(200).json({ expense });
  },

  async remove(req: Request, res: Response): Promise<void> {
    const { householdId } = getAuth(req);
    await expensesService.remove(householdId, getIdParam(req));
    res.status(204).send();
  },

  async copyPreview(req: Request, res: Response): Promise<void> {
    const { householdId } = getAuth(req);
    const { year, month } = periodQuerySchema.parse(req.query);
    res.status(200).json(await expensesService.previewCopyFromPrevious(householdId, year, month));
  },

  async copyPrevious(req: Request, res: Response): Promise<void> {
    const { householdId, userId } = getAuth(req);
    const payload = copyPreviousMonthSchema.parse(req.body);
    res.status(201).json(await expensesService.copyFromPrevious(householdId, userId, payload));
  },
};
