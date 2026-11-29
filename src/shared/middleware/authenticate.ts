import type { NextFunction, Request, Response } from 'express';
import { Errors } from '../errors/app-error.js';
import { verifyAuthToken, type AuthTokenPayload } from '../utils/jwt.js';

declare global {
  namespace Express {
    interface Request {
      auth?: AuthTokenPayload;
    }
  }
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    next(Errors.unauthorized());
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    next(Errors.unauthorized());
    return;
  }

  try {
    req.auth = verifyAuthToken(token);
    next();
  } catch {
    next(Errors.unauthorized('Tu sesión expiró o es inválida. Inicia sesión nuevamente.'));
  }
}
