import type { ExpenseCategory, ExpenseRecord, PaymentSource } from '../../db/schema.js';
import { Errors } from '../../shared/errors/app-error.js';
import { getPreviousMonth } from '../../shared/utils/date.js';
import { authRepository } from '../auth/auth.repository.js';
import { expensesRepository, type NewExpenseRow } from './expenses.repository.js';
import type {
  CopyPreviousMonthInput,
  CreateExpenseInput,
  UpdateExpenseInput,
} from './expenses.schema.js';

export interface CategoryBreakdownItem {
  category: ExpenseCategory;
  totalClp: number;
  count: number;
}

export interface MonthlySummary {
  householdIncomeClp: number;
  /** Income minus the expenses paid from salary. */
  availableClp: number;
  totalClp: number;
  paidClp: number;
  pendingClp: number;
  /** Part of `totalClp` and `paidClp` that comes from savings instead of salary. */
  fromSavingsClp: number;
  fromSavingsPaidClp: number;
  totalCount: number;
  paidCount: number;
  pendingCount: number;
  installmentCount: number;
  installmentTotalClp: number;
  previousMonthCount: number;
  /** Expenses paid from salary only. */
  byCategory: CategoryBreakdownItem[];
}

export interface CopyPreviewItem {
  sourceExpense: ExpenseRecord;
  nextInstallment: number | null;
  totalInstallments: number | null;
  isFinished: boolean;
  alreadyCopied: boolean;
  selectedByDefault: boolean;
}

function buildMonthlySummary(
  items: ExpenseRecord[],
  previousMonthCount: number,
  householdIncomeClp: number,
): MonthlySummary {
  let totalClp = 0;
  let paidClp = 0;
  let pendingClp = 0;
  let fromSavingsClp = 0;
  let fromSavingsPaidClp = 0;
  let paidCount = 0;
  let installmentCount = 0;
  let installmentTotalClp = 0;
  const categoryMap = new Map<ExpenseCategory, { totalClp: number; count: number }>();

  for (const item of items) {
    totalClp += item.amountClp;
    if (item.isPaid) {
      paidClp += item.amountClp;
      paidCount += 1;
    } else {
      pendingClp += item.amountClp;
    }
    if (item.paidFrom === 'ahorros') {
      fromSavingsClp += item.amountClp;
      if (item.isPaid) fromSavingsPaidClp += item.amountClp;
    }
    if (item.isInstallment) {
      installmentCount += 1;
      installmentTotalClp += item.amountClp;
    }
    if (item.paidFrom === 'ahorros') continue;
    const existing = categoryMap.get(item.category) ?? { totalClp: 0, count: 0 };
    existing.totalClp += item.amountClp;
    existing.count += 1;
    categoryMap.set(item.category, existing);
  }

  const byCategory: CategoryBreakdownItem[] = Array.from(categoryMap.entries())
    .map(([category, data]) => ({
      category,
      totalClp: data.totalClp,
      count: data.count,
    }))
    .sort((a, b) => b.totalClp - a.totalClp);

  return {
    householdIncomeClp,
    availableClp: householdIncomeClp - (totalClp - fromSavingsClp),
    totalClp,
    paidClp,
    pendingClp,
    fromSavingsClp,
    fromSavingsPaidClp,
    totalCount: items.length,
    paidCount,
    pendingCount: items.length - paidCount,
    installmentCount,
    installmentTotalClp,
    previousMonthCount,
    byCategory,
  };
}

/** Money set aside for savings cannot itself be paid from savings. */
function resolvePaidFrom<T extends PaymentSource | undefined>(category: ExpenseCategory, paidFrom: T) {
  return category === 'ahorro' ? 'sueldo' : paidFrom;
}

const EXPENSE_NOT_FOUND = 'No encontramos el gasto solicitado.';

function collectCopiedSourceIds(items: ExpenseRecord[]): Set<string> {
  return new Set(items.map((item) => item.copiedFromId).filter((id): id is string => Boolean(id)));
}

async function loadRolloverPeriods(householdId: string, year: number, month: number) {
  const sourcePeriod = getPreviousMonth(year, month);
  const [sourceItems, targetItems] = await Promise.all([
    expensesRepository.listByPeriod(householdId, sourcePeriod.year, sourcePeriod.month),
    expensesRepository.listByPeriod(householdId, year, month),
  ]);
  return { sourcePeriod, sourceItems, copiedSourceIds: collectCopiedSourceIds(targetItems) };
}

function computeRolloverState(expense: ExpenseRecord): {
  nextInstallment: number | null;
  totalInstallments: number | null;
  isFinished: boolean;
} {
  if (!expense.isInstallment || !expense.currentInstallment || !expense.totalInstallments) {
    return { nextInstallment: null, totalInstallments: null, isFinished: false };
  }

  if (expense.currentInstallment >= expense.totalInstallments) {
    return {
      nextInstallment: expense.currentInstallment,
      totalInstallments: expense.totalInstallments,
      isFinished: true,
    };
  }

  return {
    nextInstallment: expense.currentInstallment + 1,
    totalInstallments: expense.totalInstallments,
    isFinished: false,
  };
}

export const expensesService = {
  async listPeriod(householdId: string, year: number, month: number) {
    const prev = getPreviousMonth(year, month);
    const [items, previousItems, members] = await Promise.all([
      expensesRepository.listByPeriod(householdId, year, month),
      expensesRepository.listByPeriod(householdId, prev.year, prev.month),
      authRepository.listHouseholdMembers(householdId),
    ]);

    const householdIncomeClp = members.reduce((sum, member) => sum + member.monthlyIncomeClp, 0);

    return {
      period: { year, month },
      expenses: items,
      summary: buildMonthlySummary(items, previousItems.length, householdIncomeClp),
    };
  },

  async create(householdId: string, userId: string, input: CreateExpenseInput) {
    const row: NewExpenseRow = {
      householdId,
      createdBy: userId,
      name: input.name,
      category: input.category,
      amountClp: input.amountClp,
      year: input.year,
      month: input.month,
      isInstallment: input.isInstallment,
      currentInstallment: input.isInstallment ? (input.currentInstallment ?? 1) : null,
      totalInstallments: input.isInstallment ? (input.totalInstallments ?? 1) : null,
      isPaid: input.isPaid,
      paidAt: input.isPaid ? new Date() : null,
      paidFrom: resolvePaidFrom(input.category, input.paidFrom),
      dueDay: input.dueDay ?? null,
      clientNumber: input.clientNumber || null,
      notes: input.notes ?? null,
    };

    return expensesRepository.create(row);
  },

  async update(householdId: string, expenseId: string, input: UpdateExpenseInput) {
    const existing = await expensesRepository.findByIdForHousehold(expenseId, householdId);
    if (!existing) {
      throw Errors.notFound(EXPENSE_NOT_FOUND);
    }

    const nextIsInstallment = input.isInstallment ?? existing.isInstallment;
    const nextCurrent = nextIsInstallment
      ? (input.currentInstallment ?? existing.currentInstallment)
      : null;
    const nextTotal = nextIsInstallment
      ? (input.totalInstallments ?? existing.totalInstallments)
      : null;

    if (nextIsInstallment) {
      if (!nextCurrent || !nextTotal || nextCurrent > nextTotal) {
        throw Errors.badRequest('Revisa el número de cuota actual y total.');
      }
    }

    // Drizzle skips `undefined` keys in .set(), so omitted fields stay untouched.
    const patch: Partial<NewExpenseRow> = {
      name: input.name,
      category: input.category,
      amountClp: input.amountClp,
      dueDay: input.dueDay,
      clientNumber: input.clientNumber,
      paidFrom: resolvePaidFrom(input.category ?? existing.category, input.paidFrom),
      notes: input.notes,
      isInstallment: nextIsInstallment,
      currentInstallment: nextCurrent,
      totalInstallments: nextTotal,
    };

    if (input.isPaid !== undefined) {
      patch.isPaid = input.isPaid;
      patch.paidAt = input.isPaid ? (existing.paidAt ?? new Date()) : null;
    }

    const updated = await expensesRepository.update(expenseId, householdId, patch);
    if (!updated) {
      throw Errors.notFound(EXPENSE_NOT_FOUND);
    }
    return updated;
  },

  async remove(householdId: string, expenseId: string) {
    const removed = await expensesRepository.remove(expenseId, householdId);
    if (!removed) {
      throw Errors.notFound(EXPENSE_NOT_FOUND);
    }
  },

  async previewCopyFromPrevious(householdId: string, year: number, month: number) {
    const { sourcePeriod, sourceItems, copiedSourceIds } = await loadRolloverPeriods(
      householdId,
      year,
      month,
    );

    const items: CopyPreviewItem[] = sourceItems.map((sourceExpense) => {
      const { nextInstallment, totalInstallments, isFinished } = computeRolloverState(sourceExpense);
      const alreadyCopied = copiedSourceIds.has(sourceExpense.id);
      return {
        sourceExpense,
        nextInstallment,
        totalInstallments,
        isFinished,
        alreadyCopied,
        selectedByDefault: !isFinished && !alreadyCopied,
      };
    });

    return {
      sourcePeriod,
      targetPeriod: { year, month },
      items,
    };
  },

  async copyFromPrevious(householdId: string, userId: string, input: CopyPreviousMonthInput) {
    const { sourceItems, copiedSourceIds: alreadyCopiedIds } = await loadRolloverPeriods(
      householdId,
      input.year,
      input.month,
    );

    if (sourceItems.length === 0) {
      throw Errors.badRequest('No hay gastos registrados en el mes anterior para copiar.');
    }

    const selectedIdSet = input.sourceExpenseIds ? new Set(input.sourceExpenseIds) : null;

    const rowsToInsert: NewExpenseRow[] = [];
    let skippedFinishedCount = 0;
    let skippedAlreadyCopiedCount = 0;

    for (const source of sourceItems) {
      if (selectedIdSet && !selectedIdSet.has(source.id)) {
        continue;
      }

      if (alreadyCopiedIds.has(source.id)) {
        skippedAlreadyCopiedCount += 1;
        continue;
      }

      const rollover = computeRolloverState(source);
      if (rollover.isFinished) {
        skippedFinishedCount += 1;
        continue;
      }

      rowsToInsert.push({
        householdId,
        createdBy: userId,
        name: source.name,
        category: source.category,
        amountClp: source.amountClp,
        year: input.year,
        month: input.month,
        isInstallment: source.isInstallment,
        currentInstallment: rollover.nextInstallment,
        totalInstallments: rollover.totalInstallments,
        isPaid: false,
        paidAt: null,
        paidFrom: source.paidFrom,
        dueDay: source.dueDay,
        clientNumber: source.clientNumber,
        notes: source.notes,
        copiedFromId: source.id,
      });
    }

    const created = await expensesRepository.createMany(rowsToInsert);

    return {
      created,
      copiedCount: created.length,
      skippedFinishedCount,
      skippedAlreadyCopiedCount,
    };
  },
};
