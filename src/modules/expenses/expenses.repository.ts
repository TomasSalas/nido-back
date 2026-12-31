import { and, eq } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { expenses, type ExpenseRecord } from '../../db/schema.js';

export type NewExpenseRow = typeof expenses.$inferInsert;

/** Sorted here, not in SQL, so accents and case do not depend on the database collation. */
const nameCollator = new Intl.Collator('es-CL', { numeric: true, sensitivity: 'base' });

function byName(a: ExpenseRecord, b: ExpenseRecord): number {
  return nameCollator.compare(a.name, b.name) || a.id.localeCompare(b.id);
}

export const expensesRepository = {
  async listByPeriod(householdId: string, year: number, month: number): Promise<ExpenseRecord[]> {
    const rows = await db
      .select()
      .from(expenses)
      .where(
        and(
          eq(expenses.householdId, householdId),
          eq(expenses.year, year),
          eq(expenses.month, month),
        ),
      );
    return rows.sort(byName);
  },

  async findByIdForHousehold(id: string, householdId: string): Promise<ExpenseRecord | undefined> {
    const [expense] = await db
      .select()
      .from(expenses)
      .where(and(eq(expenses.id, id), eq(expenses.householdId, householdId)))
      .limit(1);
    return expense;
  },

  async create(row: NewExpenseRow): Promise<ExpenseRecord> {
    const [created] = await db.insert(expenses).values(row).returning();
    if (!created) {
      throw new Error('Failed to create expense');
    }
    return created;
  },

  async createMany(rows: NewExpenseRow[]): Promise<ExpenseRecord[]> {
    if (rows.length === 0) return [];
    return db.insert(expenses).values(rows).returning();
  },

  async update(
    id: string,
    householdId: string,
    patch: Partial<NewExpenseRow>,
  ): Promise<ExpenseRecord | undefined> {
    const [updated] = await db
      .update(expenses)
      .set({ ...patch, updatedAt: new Date() })
      .where(and(eq(expenses.id, id), eq(expenses.householdId, householdId)))
      .returning();
    return updated;
  },

  async remove(id: string, householdId: string): Promise<boolean> {
    const deleted = await db
      .delete(expenses)
      .where(and(eq(expenses.id, id), eq(expenses.householdId, householdId)))
      .returning({ id: expenses.id });
    return deleted.length > 0;
  },
};
