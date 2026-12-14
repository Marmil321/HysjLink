import type { EncryptedPayload } from './secret.js';

export interface EncryptionService {
  encrypt(plaintext: string, passphrase?: string | null): Promise<EncryptedPayload>;
  decrypt(payload: EncryptedPayload, passphrase?: string | null): Promise<string>;
}
