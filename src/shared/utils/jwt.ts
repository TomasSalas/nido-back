import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';

export interface AuthTokenPayload {
  userId: string;
  householdId: string;
  email: string;
}

export function signAuthToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: '30d' });
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, env.JWT_SECRET);
  if (typeof decoded === 'string' || !decoded.userId || !decoded.householdId) {
    throw new Error('Invalid token payload');
  }
  return {
    userId: String(decoded.userId),
    householdId: String(decoded.householdId),
    email: String(decoded.email),
  };
}
