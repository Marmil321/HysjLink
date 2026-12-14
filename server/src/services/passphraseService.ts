import type { EncryptionService } from '../types/encryption.js';
import type { PassphraseService } from '../types/passphrase.js';
import type { EncryptedPayload } from '../types/secret.js';

export function createPassphraseService(encryptionService: EncryptionService): PassphraseService {
  function hasPassphrase({ passphraseSalt }: EncryptedPayload): boolean {
    return passphraseSalt !== null;
  }

  return {
    hasPassphrase,

    decryptWithPassphrase(payload: EncryptedPayload, passphrase: string | null): string | null {
      if (!hasPassphrase(payload)) {
        return encryptionService.decrypt(payload);
      }
      try {
        return encryptionService.decrypt(payload, passphrase);
      } catch {
        return null;
      }
    },
  };
}
