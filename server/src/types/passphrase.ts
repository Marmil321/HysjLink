import type { EncryptedPayload } from './secret.js';

export interface PassphraseService {
  hasPassphrase(payload: EncryptedPayload): boolean;
  decryptWithPassphrase(
    payload: EncryptedPayload,
    passphrase: string | null,
  ): Promise<string | null>;
}
