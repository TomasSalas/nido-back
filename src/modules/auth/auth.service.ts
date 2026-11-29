import { Errors } from '../../shared/errors/app-error.js';
import { generateInviteCode } from '../../shared/utils/date.js';
import {
  generateRefreshToken,
  getRefreshTokenExpiresAt,
  hashRefreshToken,
  signAuthToken,
} from '../../shared/utils/jwt.js';
import { hashPassword, verifyPassword } from '../../shared/utils/password.js';
import { authRepository, toPublicUser } from './auth.repository.js';
import type {
  LoginInput,
  LogoutInput,
  RefreshInput,
  RegisterInput,
  UpdateHouseholdIncomesInput,
} from './auth.schema.js';

async function generateUniqueInviteCode(): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const candidate = generateInviteCode(6);
    const existing = await authRepository.findHouseholdByInviteCode(candidate);
    if (!existing) return candidate;
  }
  return generateInviteCode(8);
}

async function issueSessionTokens(user: { id: string; householdId: string; email: string }) {
  const token = signAuthToken({
    userId: user.id,
    householdId: user.householdId,
    email: user.email,
  });
  const refreshToken = generateRefreshToken();
  await authRepository.createRefreshToken({
    userId: user.id,
    tokenHash: hashRefreshToken(refreshToken),
    expiresAt: getRefreshTokenExpiresAt(),
  });
  return { token, refreshToken };
}

export const authService = {
  async register(input: RegisterInput) {
    const existingUser = await authRepository.findUserByEmail(input.email);
    if (existingUser) {
      throw Errors.conflict('Ya existe una cuenta registrada con ese correo.');
    }

    let household;
    if (input.inviteCode) {
      household = await authRepository.findHouseholdByInviteCode(input.inviteCode);
      if (!household) {
        throw Errors.notFound('No encontramos un Nido con ese código de invitación.');
      }
    } else {
      const inviteCode = await generateUniqueInviteCode();
      household = await authRepository.createHousehold(
        input.householdName ?? `Nido de ${input.name}`,
        inviteCode,
      );
    }

    const passwordHash = await hashPassword(input.password);
    const user = await authRepository.createUser({
      householdId: household.id,
      name: input.name,
      email: input.email,
      passwordHash,
    });

    const members = await authRepository.listHouseholdMembers(household.id);
    const { token, refreshToken } = await issueSessionTokens(user);

    return {
      token,
      refreshToken,
      user: toPublicUser(user),
      household,
      members,
    };
  },

  async login(input: LoginInput) {
    const user = await authRepository.findUserByEmail(input.email);
    if (!user) {
      throw Errors.unauthorized('Correo o contraseña incorrectos.');
    }

    const isValid = await verifyPassword(input.password, user.passwordHash);
    if (!isValid) {
      throw Errors.unauthorized('Correo o contraseña incorrectos.');
    }

    const household = await authRepository.findHouseholdById(user.householdId);
    if (!household) {
      throw Errors.notFound('No encontramos el hogar asociado a esta cuenta.');
    }

    const members = await authRepository.listHouseholdMembers(household.id);
    const { token, refreshToken } = await issueSessionTokens(user);

    return {
      token,
      refreshToken,
      user: toPublicUser(user),
      household,
      members,
    };
  },

  async refresh(input: RefreshInput) {
    const tokenHash = hashRefreshToken(input.refreshToken);
    const existing = await authRepository.findValidRefreshToken(tokenHash);
    if (!existing) {
      throw Errors.unauthorized('Tu sesión expiró. Inicia sesión nuevamente.');
    }

    const user = await authRepository.findUserById(existing.userId);
    if (!user) {
      throw Errors.unauthorized('Tu sesión expiró. Inicia sesión nuevamente.');
    }

    const newRefreshToken = generateRefreshToken();
    await authRepository.rotateRefreshToken({
      oldTokenId: existing.id,
      userId: user.id,
      newTokenHash: hashRefreshToken(newRefreshToken),
      newExpiresAt: getRefreshTokenExpiresAt(),
    });

    const token = signAuthToken({
      userId: user.id,
      householdId: user.householdId,
      email: user.email,
    });

    return {
      token,
      refreshToken: newRefreshToken,
    };
  },

  async logout(input: LogoutInput) {
    if (!input.refreshToken) return;
    await authRepository.revokeRefreshTokenByHash(hashRefreshToken(input.refreshToken));
  },

  async getSession(userId: string) {
    const user = await authRepository.findUserById(userId);
    if (!user) {
      throw Errors.unauthorized();
    }

    const household = await authRepository.findHouseholdById(user.householdId);
    if (!household) {
      throw Errors.notFound('No encontramos tu hogar.');
    }

    const members = await authRepository.listHouseholdMembers(household.id);

    return {
      user: toPublicUser(user),
      household,
      members,
    };
  },

  async updateHouseholdIncomes(
    householdId: string,
    userId: string,
    input: UpdateHouseholdIncomesInput,
  ) {
    const currentMembers = await authRepository.listHouseholdMembers(householdId);
    const memberIds = new Set(currentMembers.map((m) => m.id));

    const validIncomes = input.incomes.filter((item) => memberIds.has(item.userId));
    if (validIncomes.length === 0) {
      throw Errors.badRequest('No se encontraron integrantes válidos para actualizar.');
    }

    await authRepository.updateMemberIncomes(householdId, validIncomes);
    return authService.getSession(userId);
  },
};
