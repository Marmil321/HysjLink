import type { EncryptedPayload } from './secret.js';

export interface EncryptionService {
  encrypt(plaintext: string): EncryptedPayload;
  decrypt(payload: EncryptedPayload): string;
}
