import type { EncryptionService } from '../types/encryption.js';
import type { PassphraseService } from '../types/passphrase.js';
import type { EncryptedPayload } from '../types/secret.js';

export function createPassphraseService(encryptionService: EncryptionService): PassphraseService {
  function hasPassphrase({ passphraseSalt }: EncryptedPayload): boolean {
    return passphraseSalt !== null;
  }

  return {
    hasPassphrase,

    async decryptWithPassphrase(
      payload: EncryptedPayload,
      passphrase: string | null,
    ): Promise<string | null> {
      if (!hasPassphrase(payload)) {
        return encryptionService.decrypt(payload);
      }
      try {
        return await encryptionService.decrypt(payload, passphrase);
      } catch {
        return null;
      }
    },
  };
}
