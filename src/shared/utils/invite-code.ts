import { randomBytes } from 'node:crypto';

/** Unambiguous alphabet: no 0/O or 1/I to avoid typos when sharing the code. */
const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateInviteCode(length = 6): string {
  const bytes = randomBytes(length);
  let code = '';
  for (const byte of bytes) {
    code += INVITE_ALPHABET[byte % INVITE_ALPHABET.length];
  }
  return code;
}
