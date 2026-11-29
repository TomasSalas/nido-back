import type { Request, Response } from 'express';
import { Errors } from '../../shared/errors/app-error.js';
import {
  copyPreviousMonthSchema,
  createExpenseSchema,
  periodQuerySchema,
  updateExpenseSchema,
} from './expenses.schema.js';
import { expensesService } from './expenses.service.js';

export const expensesController = {
  async list(req: Request, res: Response): Promise<void> {
    const query = periodQuerySchema.parse(req.query);
    const data = await expensesService.listPeriod(req.auth!.householdId, query.year, query.month);
    res.status(200).json(data);
  },

  async create(req: Request, res: Response): Promise<void> {
    const payload = createExpenseSchema.parse(req.body);
    const created = await expensesService.create(
      req.auth!.householdId,
      req.auth!.userId,
      payload,
    );
    res.status(201).json({ expense: created });
  },

  async update(req: Request, res: Response): Promise<void> {
    const id = req.params.id;
    if (typeof id !== 'string' || !id) {
      throw Errors.badRequest('ID de gasto inválido.');
    }
    const payload = updateExpenseSchema.parse(req.body);
    const updated = await expensesService.update(req.auth!.householdId, id, payload);
    res.status(200).json({ expense: updated });
  },

  async remove(req: Request, res: Response): Promise<void> {
    const id = req.params.id;
    if (typeof id !== 'string' || !id) {
      throw Errors.badRequest('ID de gasto inválido.');
    }
    await expensesService.remove(req.auth!.householdId, id);
    res.status(204).send();
  },

  async copyPreview(req: Request, res: Response): Promise<void> {
    const query = periodQuerySchema.parse(req.query);
    const preview = await expensesService.previewCopyFromPrevious(
      req.auth!.householdId,
      query.year,
      query.month,
    );
    res.status(200).json(preview);
  },

  async copyPrevious(req: Request, res: Response): Promise<void> {
    const payload = copyPreviousMonthSchema.parse(req.body);
    const result = await expensesService.copyFromPrevious(
      req.auth!.householdId,
      req.auth!.userId,
      payload,
    );
    res.status(201).json(result);
  },
};
