import type { SavingsMovementType } from '../../db/schema.js';
import { Errors } from '../../shared/errors/app-error.js';
import { savingsRepository } from './savings.repository.js';
import type { CreateSavingsMovementInput } from './savings.schema.js';

export interface SavingsEntry {
  id: string;
  /** Entries from expenses are edited in the ledger; manual ones can be deleted here. */
  source: 'expense' | 'manual';
  type: SavingsMovementType;
  label: string | null;
  /** Positive when the balance goes up, negative when it goes down. */
  deltaClp: number;
  year: number;
  month: number;
  date: Date;
}

export interface SavingsMonth {
  year: number;
  month: number;
  inClp: number;
  outClp: number;
  balanceClp: number;
}

const monthIndex = (entry: { year: number; month: number }) => entry.year * 12 + entry.month - 1;

/** One row per month from the first entry to the last, including months without movements. */
export function buildMonthlyBalances(entries: SavingsEntry[]): SavingsMonth[] {
  if (entries.length === 0) return [];
  const indexes = entries.map(monthIndex);
  const first = Math.min(...indexes);
  const last = Math.max(...indexes);

  const months: SavingsMonth[] = Array.from({ length: last - first + 1 }, (_, offset) => ({
    year: Math.floor((first + offset) / 12),
    month: ((first + offset) % 12) + 1,
    inClp: 0,
    outClp: 0,
    balanceClp: 0,
  }));

  for (const entry of entries) {
    const row = months[monthIndex(entry) - first];
    if (!row) continue;
    if (entry.deltaClp > 0) row.inClp += entry.deltaClp;
    else row.outClp -= entry.deltaClp;
  }

  let balance = 0;
  for (const row of months) {
    balance += row.inClp - row.outClp;
    row.balanceClp = balance;
  }
  return months;
}

export const savingsService = {
  async overview(householdId: string) {
    const [manual, paidExpenses] = await Promise.all([
      savingsRepository.listMovements(householdId),
      savingsRepository.listPaidSavingsExpenses(householdId),
    ]);

    const entries: SavingsEntry[] = [
      ...manual.map((item): SavingsEntry => ({
        id: item.id,
        source: 'manual',
        type: item.type,
        label: item.note,
        deltaClp: item.type === 'withdrawal' ? -item.amountClp : item.amountClp,
        year: item.year,
        month: item.month,
        date: item.createdAt,
      })),
      ...paidExpenses.map((item): SavingsEntry => {
        const isDeposit = item.category === 'ahorro';
        return {
          id: item.id,
          source: 'expense',
          type: isDeposit ? 'deposit' : 'withdrawal',
          label: item.name,
          deltaClp: isDeposit ? item.amountClp : -item.amountClp,
          year: item.year,
          month: item.month,
          date: item.paidAt ?? item.updatedAt,
        };
      }),
    ].sort((a, b) => monthIndex(b) - monthIndex(a) || b.date.getTime() - a.date.getTime());

    return {
      balanceClp: entries.reduce((sum, entry) => sum + entry.deltaClp, 0),
      months: buildMonthlyBalances(entries),
      entries,
    };
  },

  async create(householdId: string, userId: string, input: CreateSavingsMovementInput) {
    return savingsRepository.create({
      householdId,
      createdBy: userId,
      type: input.type,
      amountClp: input.amountClp,
      year: input.year,
      month: input.month,
      note: input.note || null,
    });
  },

  async remove(householdId: string, id: string) {
    const removed = await savingsRepository.remove(id, householdId);
    if (!removed) {
      throw Errors.notFound('No encontramos el movimiento solicitado.');
    }
  },
};
