import { createHash, randomBytes } from 'node:crypto';

const REVOKE_KEY_BYTES = 32;

export function generateRevokeKey(): string {
  return randomBytes(REVOKE_KEY_BYTES).toString('base64url');
}

export function hashRevokeKey(revokeKey: string): Buffer {
  return createHash('sha256').update(revokeKey).digest();
}
