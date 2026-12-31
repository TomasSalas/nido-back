import { and, eq, gt, or } from 'drizzle-orm';
import { db } from '../../db/index.js';
import {
  expenses,
  savingsMovements,
  type ExpenseRecord,
  type SavingsMovementRecord,
} from '../../db/schema.js';

export const savingsRepository = {
  async listMovements(householdId: string): Promise<SavingsMovementRecord[]> {
    return db.select().from(savingsMovements).where(eq(savingsMovements.householdId, householdId));
  },

  /** Paid expenses that move the savings balance: deposits (category) and payments made from it. */
  async listPaidSavingsExpenses(householdId: string): Promise<ExpenseRecord[]> {
    return db
      .select()
      .from(expenses)
      .where(
        and(
          eq(expenses.householdId, householdId),
          eq(expenses.isPaid, true),
          gt(expenses.amountClp, 0),
          or(eq(expenses.category, 'ahorro'), eq(expenses.paidFrom, 'ahorros')),
        ),
      );
  },

  async create(row: typeof savingsMovements.$inferInsert): Promise<SavingsMovementRecord> {
    const [created] = await db.insert(savingsMovements).values(row).returning();
    if (!created) {
      throw new Error('Failed to create savings movement');
    }
    return created;
  },

  async remove(id: string, householdId: string): Promise<boolean> {
    const deleted = await db
      .delete(savingsMovements)
      .where(and(eq(savingsMovements.id, id), eq(savingsMovements.householdId, householdId)))
      .returning({ id: savingsMovements.id });
    return deleted.length > 0;
  },
};
