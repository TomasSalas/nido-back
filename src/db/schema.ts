import {
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const EXPENSE_CATEGORIES = [
  'vivienda',
  'creditos',
  'servicios',
  'alimentacion',
  'transporte',
  'salud',
  'suscripciones',
  'ahorro',
  'otros',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

/** Where the money for an expense comes from. */
export const PAYMENT_SOURCES = ['sueldo', 'ahorros'] as const;

export type PaymentSource = (typeof PAYMENT_SOURCES)[number];

export const SAVINGS_MOVEMENT_TYPES = ['initial', 'deposit', 'withdrawal', 'interest'] as const;

export type SavingsMovementType = (typeof SAVINGS_MOVEMENT_TYPES)[number];

export const households = pgTable('households', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 120 }).notNull(),
  inviteCode: varchar('invite_code', { length: 12 }).notNull().unique(),
  incomesConfigured: boolean('incomes_configured').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    householdId: uuid('household_id')
      .notNull()
      .references(() => households.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 120 }).notNull(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    passwordHash: text('password_hash').notNull(),
    monthlyIncomeClp: integer('monthly_income_clp').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('users_household_idx').on(table.householdId)],
);

export const expenses = pgTable(
  'expenses',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    householdId: uuid('household_id')
      .notNull()
      .references(() => households.id, { onDelete: 'cascade' }),
    createdBy: uuid('created_by')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    name: varchar('name', { length: 160 }).notNull(),
    category: varchar('category', { length: 40 }).$type<ExpenseCategory>().notNull().default('otros'),
    amountClp: integer('amount_clp').notNull(),
    year: integer('year').notNull(),
    month: integer('month').notNull(),
    isInstallment: boolean('is_installment').notNull().default(false),
    currentInstallment: integer('current_installment'),
    totalInstallments: integer('total_installments'),
    isPaid: boolean('is_paid').notNull().default(false),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    paidFrom: varchar('paid_from', { length: 10 }).$type<PaymentSource>().notNull().default('sueldo'),
    dueDay: integer('due_day'),
    clientNumber: varchar('client_number', { length: 60 }),
    notes: text('notes'),
    copiedFromId: uuid('copied_from_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('expenses_household_period_idx').on(table.householdId, table.year, table.month)],
);

/** Manual savings movements. Deposits and payments made through expenses are derived, not stored here. */
export const savingsMovements = pgTable(
  'savings_movements',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    householdId: uuid('household_id')
      .notNull()
      .references(() => households.id, { onDelete: 'cascade' }),
    createdBy: uuid('created_by')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    type: varchar('type', { length: 12 }).$type<SavingsMovementType>().notNull(),
    amountClp: integer('amount_clp').notNull(),
    year: integer('year').notNull(),
    month: integer('month').notNull(),
    note: varchar('note', { length: 160 }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('savings_movements_household_idx').on(table.householdId)],
);

export const refreshTokens = pgTable(
  'refresh_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: varchar('token_hash', { length: 64 }).notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('refresh_tokens_user_idx').on(table.userId)],
);

export type HouseholdRecord = typeof households.$inferSelect;
export type UserRecord = typeof users.$inferSelect;
export type ExpenseRecord = typeof expenses.$inferSelect;
export type SavingsMovementRecord = typeof savingsMovements.$inferSelect;
export type RefreshTokenRecord = typeof refreshTokens.$inferSelect;
