import { z } from 'zod';
import { EXPENSE_CATEGORIES, PAYMENT_SOURCES } from '../../db/schema.js';

const periodFields = {
  year: z.coerce.number().int().min(2020).max(2100),
  month: z.coerce.number().int().min(1).max(12),
};

export const periodQuerySchema = z.object(periodFields);

const baseExpenseFields = {
  name: z.string().trim().min(1, 'Ingresa el nombre del gasto.').max(160),
  category: z.enum(EXPENSE_CATEGORIES).default('otros'),
  amountClp: z.coerce
    .number()
    .int('El monto debe ser un número entero en CLP.')
    .min(0, 'El monto no puede ser negativo.')
    .max(999_999_999),
  ...periodFields,
  isInstallment: z.boolean().default(false),
  currentInstallment: z.coerce.number().int().min(1).max(600).nullable().optional(),
  totalInstallments: z.coerce.number().int().min(1).max(600).nullable().optional(),
  isPaid: z.boolean().default(false),
  paidFrom: z.enum(PAYMENT_SOURCES).default('sueldo'),
  dueDay: z.coerce.number().int().min(1).max(31).nullable().optional(),
  clientNumber: z.string().trim().max(60).nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
};

function validateInstallments(
  data: {
    isInstallment?: boolean;
    currentInstallment?: number | null;
    totalInstallments?: number | null;
  },
  ctx: z.RefinementCtx,
) {
  if (!data.isInstallment) return;

  if (!data.currentInstallment || !data.totalInstallments) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Indica la cuota actual y el total de cuotas.',
      path: ['currentInstallment'],
    });
    return;
  }

  if (data.currentInstallment > data.totalInstallments) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'La cuota actual no puede superar el total de cuotas.',
      path: ['currentInstallment'],
    });
  }
}

export const createExpenseSchema = z.object(baseExpenseFields).superRefine(validateInstallments);

export const updateExpenseSchema = z
  .object({
    name: baseExpenseFields.name.optional(),
    category: z.enum(EXPENSE_CATEGORIES).optional(),
    amountClp: baseExpenseFields.amountClp.optional(),
    isInstallment: z.boolean().optional(),
    currentInstallment: baseExpenseFields.currentInstallment,
    totalInstallments: baseExpenseFields.totalInstallments,
    isPaid: z.boolean().optional(),
    paidFrom: z.enum(PAYMENT_SOURCES).optional(),
    dueDay: baseExpenseFields.dueDay,
    clientNumber: baseExpenseFields.clientNumber,
    notes: baseExpenseFields.notes,
  })
  .superRefine(validateInstallments);

export const copyPreviousMonthSchema = z.object({
  ...periodFields,
  sourceExpenseIds: z.array(z.string().uuid()).optional(),
});

export type PeriodQuery = z.infer<typeof periodQuerySchema>;
export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type UpdateExpenseInput = z.infer<typeof updateExpenseSchema>;
export type CopyPreviousMonthInput = z.infer<typeof copyPreviousMonthSchema>;
