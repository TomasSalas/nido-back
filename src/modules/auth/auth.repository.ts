import { and, asc, eq, gt, isNull } from 'drizzle-orm';
import { db } from '../../db/index.js';
import {
  households,
  refreshTokens,
  users,
  type HouseholdRecord,
  type RefreshTokenRecord,
  type UserRecord,
} from '../../db/schema.js';

export interface PublicUser {
  id: string;
  householdId: string;
  name: string;
  email: string;
  monthlyIncomeClp: number;
  createdAt: Date;
}

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    householdId: user.householdId,
    name: user.name,
    email: user.email,
    monthlyIncomeClp: user.monthlyIncomeClp,
    createdAt: user.createdAt,
  };
}

export const authRepository = {
  async findUserByEmail(email: string): Promise<UserRecord | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return user;
  },

  async findUserById(id: string): Promise<UserRecord | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return user;
  },

  async findHouseholdById(id: string): Promise<HouseholdRecord | undefined> {
    const [household] = await db.select().from(households).where(eq(households.id, id)).limit(1);
    return household;
  },

  async findHouseholdByInviteCode(inviteCode: string): Promise<HouseholdRecord | undefined> {
    const [household] = await db
      .select()
      .from(households)
      .where(eq(households.inviteCode, inviteCode))
      .limit(1);
    return household;
  },

  async listHouseholdMembers(householdId: string): Promise<PublicUser[]> {
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.householdId, householdId))
      .orderBy(asc(users.createdAt));
    return rows.map(toPublicUser);
  },

  async updateMemberIncomes(
    householdId: string,
    incomes: Array<{ userId: string; monthlyIncomeClp: number }>,
  ): Promise<void> {
    await db.transaction(async (tx) => {
      for (const item of incomes) {
        await tx
          .update(users)
          .set({ monthlyIncomeClp: item.monthlyIncomeClp })
          .where(and(eq(users.id, item.userId), eq(users.householdId, householdId)));
      }
      await tx
        .update(households)
        .set({ incomesConfigured: true })
        .where(eq(households.id, householdId));
    });
  },

  async createHousehold(name: string, inviteCode: string): Promise<HouseholdRecord> {
    const [household] = await db
      .insert(households)
      .values({ name, inviteCode })
      .returning();
    if (!household) {
      throw new Error('Failed to create household');
    }
    return household;
  },

  async createUser(params: {
    householdId: string;
    name: string;
    email: string;
    passwordHash: string;
  }): Promise<UserRecord> {
    const [user] = await db.insert(users).values(params).returning();
    if (!user) {
      throw new Error('Failed to create user');
    }
    return user;
  },

  async createRefreshToken(params: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<RefreshTokenRecord> {
    const [record] = await db.insert(refreshTokens).values(params).returning();
    if (!record) {
      throw new Error('Failed to persist refresh token');
    }
    return record;
  },

  async findValidRefreshToken(tokenHash: string): Promise<RefreshTokenRecord | undefined> {
    const [record] = await db
      .select()
      .from(refreshTokens)
      .where(
        and(
          eq(refreshTokens.tokenHash, tokenHash),
          isNull(refreshTokens.revokedAt),
          gt(refreshTokens.expiresAt, new Date()),
        ),
      )
      .limit(1);
    return record;
  },

  async rotateRefreshToken(params: {
    oldTokenId: string;
    userId: string;
    newTokenHash: string;
    newExpiresAt: Date;
  }): Promise<void> {
    await db.transaction(async (tx) => {
      await tx
        .update(refreshTokens)
        .set({ revokedAt: new Date() })
        .where(eq(refreshTokens.id, params.oldTokenId));

      await tx.insert(refreshTokens).values({
        userId: params.userId,
        tokenHash: params.newTokenHash,
        expiresAt: params.newExpiresAt,
      });
    });
  },

  async revokeRefreshTokenByHash(tokenHash: string): Promise<void> {
    await db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(and(eq(refreshTokens.tokenHash, tokenHash), isNull(refreshTokens.revokedAt)));
  },
};
