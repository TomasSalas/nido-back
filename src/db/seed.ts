import { eq } from 'drizzle-orm';
import { db, pool } from './index.js';
import { households, users } from './schema.js';
import { hashPassword } from '../shared/utils/password.js';

async function seed() {
  const seedPassword = process.env.SEED_PASSWORD;
  if (!seedPassword || seedPassword.length < 6) {
    throw new Error('Define SEED_PASSWORD (mínimo 6 caracteres) antes de ejecutar el seed.');
  }

  const demoEmail = 'tsalasarancibia@gmail.com';
  const existing = await db.select().from(users).where(eq(users.email, demoEmail)).limit(1);

  if (existing.length > 0) {
    console.log('Seed ya aplicado (tsalasarancibia@gmail.com ya existe).');
    return;
  }

  const [household] = await db
    .insert(households)
    .values({
      name: 'Casa Tomás & Javiera',
      inviteCode: 'NIDO26',
      incomesConfigured: true,
    })
    .returning();

  if (!household) {
    throw new Error('No se pudo crear el hogar inicial.');
  }

  const passwordHash = await hashPassword(seedPassword);

  await db.insert(users).values([
    {
      householdId: household.id,
      name: 'Tomás',
      email: demoEmail,
      passwordHash,
      monthlyIncomeClp: 2600000,
    },
    {
      householdId: household.id,
      name: 'Javiera Monserrat Barrios Tabilo',
      email: 'jmb.tabilo@gmail.com',
      passwordHash,
      monthlyIncomeClp: 1300000,
    },
  ]);

  console.log('Seed completado: tsalasarancibia@gmail.com / jmb.tabilo@gmail.com');
}

seed()
  .catch((err) => {
    console.error('Error ejecutando seed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
