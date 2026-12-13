import type { Request } from 'express';
import { Errors } from '../errors/app-error.js';
import type { AuthTokenPayload } from '../utils/jwt.js';

/** Returns the authenticated session set by the `authenticate` middleware. */
export function getAuth(req: Request): AuthTokenPayload {
  if (!req.auth) {
    throw Errors.unauthorized();
  }
  return req.auth;
}

/** Reads the `:id` route param, rejecting empty values. */
export function getIdParam(req: Request): string {
  const { id } = req.params;
  if (typeof id !== 'string' || !id) {
    throw Errors.badRequest('ID inválido.');
  }
  return id;
}
