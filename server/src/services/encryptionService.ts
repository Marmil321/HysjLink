import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import type { EncryptionService } from '../types/encryption.js';
import type { EncryptedPayload } from '../types/secret.js';
import { generatePassphraseSalt, resolveEncryptionKey } from '../utils/passphraseKey.js';

const CIPHER_ALGORITHM = 'aes-256-gcm';
const KEY_LENGTH_BYTES = 32;
const IV_LENGTH_BYTES = 12;
const AUTH_TAG_LENGTH_BYTES = 16;

export function createEncryptionService(key: Buffer): EncryptionService {
  if (key.length !== KEY_LENGTH_BYTES) {
    throw new Error(`Encryption key must be ${KEY_LENGTH_BYTES} bytes`);
  }

  return {
    async encrypt(plaintext: string, passphrase: string | null = null): Promise<EncryptedPayload> {
      const passphraseSalt = passphrase === null ? null : generatePassphraseSalt();
      const iv = randomBytes(IV_LENGTH_BYTES);
      const cipher = createCipheriv(
        CIPHER_ALGORITHM,
        await resolveEncryptionKey(key, passphraseSalt, passphrase),
        iv,
        { authTagLength: AUTH_TAG_LENGTH_BYTES },
      );
      const encryptedPayload = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
      return { encryptedPayload, iv, authTag: cipher.getAuthTag(), passphraseSalt };
    },

    async decrypt(
      { encryptedPayload, iv, authTag, passphraseSalt }: EncryptedPayload,
      passphrase: string | null = null,
    ): Promise<string> {
      const decipher = createDecipheriv(
        CIPHER_ALGORITHM,
        await resolveEncryptionKey(key, passphraseSalt, passphrase),
        iv,
        { authTagLength: AUTH_TAG_LENGTH_BYTES },
      );
      decipher.setAuthTag(authTag);
      return Buffer.concat([decipher.update(encryptedPayload), decipher.final()]).toString('utf8');
    },
  };
}
