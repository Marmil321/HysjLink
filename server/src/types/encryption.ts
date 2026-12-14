import type { EncryptedPayload } from './secret.js';

export interface EncryptionService {
  encrypt(plaintext: string, passphrase?: string | null): EncryptedPayload;
  decrypt(payload: EncryptedPayload, passphrase?: string | null): string;
}
