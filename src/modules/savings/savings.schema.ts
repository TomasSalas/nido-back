import { z } from 'zod';
import { SAVINGS_MOVEMENT_TYPES } from '../../db/schema.js';

export const createSavingsMovementSchema = z.object({
  type: z.enum(SAVINGS_MOVEMENT_TYPES),
  amountClp: z.coerce
    .number()
    .int('El monto debe ser un número entero en CLP.')
    .min(1, 'El monto debe ser mayor a $0.')
    .max(999_999_999),
  year: z.coerce.number().int().min(2020).max(2100),
  month: z.coerce.number().int().min(1).max(12),
  note: z.string().trim().max(160).nullable().optional(),
});

export const savingsMovementIdSchema = z.string().uuid('ID inválido.');

export type CreateSavingsMovementInput = z.infer<typeof createSavingsMovementSchema>;
