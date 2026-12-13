import type { UserRecord } from '../../db/schema.js';
import { Errors } from '../../shared/errors/app-error.js';
import { generateInviteCode } from '../../shared/utils/invite-code.js';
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

const INVALID_CREDENTIALS = 'Correo o contraseña incorrectos.';
const SESSION_EXPIRED = 'Tu sesión expiró. Inicia sesión nuevamente.';
const INVITE_CODE_ATTEMPTS = 10;

async function generateUniqueInviteCode(): Promise<string> {
  for (let attempt = 0; attempt < INVITE_CODE_ATTEMPTS; attempt += 1) {
    const candidate = generateInviteCode(6);
    const existing = await authRepository.findHouseholdByInviteCode(candidate);
    if (!existing) return candidate;
  }
  return generateInviteCode(8);
}

function signAccessTokenFor(user: UserRecord): string {
  return signAuthToken({ userId: user.id, householdId: user.householdId, email: user.email });
}

async function issueSessionTokens(user: UserRecord) {
  const refreshToken = generateRefreshToken();
  await authRepository.createRefreshToken({
    userId: user.id,
    tokenHash: hashRefreshToken(refreshToken),
    expiresAt: getRefreshTokenExpiresAt(),
  });
  return { token: signAccessTokenFor(user), refreshToken };
}

/** User + household + members: the payload every session-returning endpoint shares. */
async function buildSession(user: UserRecord) {
  const household = await authRepository.findHouseholdById(user.householdId);
  if (!household) {
    throw Errors.notFound('No encontramos el hogar asociado a esta cuenta.');
  }
  const members = await authRepository.listHouseholdMembers(household.id);
  return { user: toPublicUser(user), household, members };
}

async function startSession(user: UserRecord) {
  const [session, tokens] = await Promise.all([buildSession(user), issueSessionTokens(user)]);
  return { ...tokens, ...session };
}

async function resolveHouseholdForRegistration(input: RegisterInput) {
  if (input.inviteCode) {
    const household = await authRepository.findHouseholdByInviteCode(input.inviteCode);
    if (!household) {
      throw Errors.notFound('No encontramos un Nido con ese código de invitación.');
    }
    return household;
  }

  const inviteCode = await generateUniqueInviteCode();
  return authRepository.createHousehold(input.householdName ?? `Nido de ${input.name}`, inviteCode);
}

export const authService = {
  async register(input: RegisterInput) {
    const existingUser = await authRepository.findUserByEmail(input.email);
    if (existingUser) {
      throw Errors.conflict('Ya existe una cuenta registrada con ese correo.');
    }

    const household = await resolveHouseholdForRegistration(input);
    const user = await authRepository.createUser({
      householdId: household.id,
      name: input.name,
      email: input.email,
      passwordHash: await hashPassword(input.password),
    });

    return startSession(user);
  },

  async login(input: LoginInput) {
    const user = await authRepository.findUserByEmail(input.email);
    const isValid = user ? await verifyPassword(input.password, user.passwordHash) : false;
    if (!user || !isValid) {
      throw Errors.unauthorized(INVALID_CREDENTIALS);
    }

    return startSession(user);
  },

  async refresh(input: RefreshInput) {
    const existing = await authRepository.findValidRefreshToken(hashRefreshToken(input.refreshToken));
    const user = existing ? await authRepository.findUserById(existing.userId) : undefined;
    if (!existing || !user) {
      throw Errors.unauthorized(SESSION_EXPIRED);
    }

    const refreshToken = generateRefreshToken();
    await authRepository.rotateRefreshToken({
      oldTokenId: existing.id,
      userId: user.id,
      newTokenHash: hashRefreshToken(refreshToken),
      newExpiresAt: getRefreshTokenExpiresAt(),
    });

    return { token: signAccessTokenFor(user), refreshToken };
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
    return buildSession(user);
  },

  async updateHouseholdIncomes(
    householdId: string,
    userId: string,
    input: UpdateHouseholdIncomesInput,
  ) {
    const currentMembers = await authRepository.listHouseholdMembers(householdId);
    const memberIds = new Set(currentMembers.map((member) => member.id));

    const validIncomes = input.incomes.filter((item) => memberIds.has(item.userId));
    if (validIncomes.length === 0) {
      throw Errors.badRequest('No se encontraron integrantes válidos para actualizar.');
    }

    await authRepository.updateMemberIncomes(householdId, validIncomes);
    return authService.getSession(userId);
  },
};
