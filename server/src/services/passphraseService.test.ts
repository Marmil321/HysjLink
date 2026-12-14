import { randomBytes } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import type { EncryptionService } from '../types/encryption.js';
import type { PassphraseService } from '../types/passphrase.js';
import { createEncryptionService } from './encryptionService.js';
import { createPassphraseService } from './passphraseService.js';

const KEY_LENGTH_BYTES = 32;
const PLAINTEXT = 'sk-test-api-key æøå 🔑';
const PASSPHRASE = 'correct horse battery staple';
const WRONG_PASSPHRASE = 'wrong horse battery staple';

describe('passphraseService', () => {
  let encryptionService: EncryptionService;
  let passphraseService: PassphraseService;

  beforeEach(() => {
    encryptionService = createEncryptionService(randomBytes(KEY_LENGTH_BYTES));
    passphraseService = createPassphraseService(encryptionService);
  });

  describe('hasPassphrase', () => {
    it('is false for a payload encrypted without a passphrase', async () => {
      const payload = await encryptionService.encrypt(PLAINTEXT);

      expect(passphraseService.hasPassphrase(payload)).toBe(false);
    });

    it('is true for a payload encrypted with a passphrase', async () => {
      const payload = await encryptionService.encrypt(PLAINTEXT, PASSPHRASE);

      expect(passphraseService.hasPassphrase(payload)).toBe(true);
    });
  });

  describe('decryptWithPassphrase', () => {
    it('decrypts a payload without a passphrase', async () => {
      const payload = await encryptionService.encrypt(PLAINTEXT);

      expect(await passphraseService.decryptWithPassphrase(payload, null)).toBe(PLAINTEXT);
    });

    it('ignores a passphrase given for a payload that has none', async () => {
      const payload = await encryptionService.encrypt(PLAINTEXT);

      expect(await passphraseService.decryptWithPassphrase(payload, PASSPHRASE)).toBe(PLAINTEXT);
    });

    it('decrypts a protected payload with the correct passphrase', async () => {
      const payload = await encryptionService.encrypt(PLAINTEXT, PASSPHRASE);

      expect(await passphraseService.decryptWithPassphrase(payload, PASSPHRASE)).toBe(PLAINTEXT);
    });

    it('returns null for a protected payload with the wrong passphrase', async () => {
      const payload = await encryptionService.encrypt(PLAINTEXT, PASSPHRASE);

      expect(await passphraseService.decryptWithPassphrase(payload, WRONG_PASSPHRASE)).toBeNull();
    });

    it('returns null for a protected payload when no passphrase is given', async () => {
      const payload = await encryptionService.encrypt(PLAINTEXT, PASSPHRASE);

      expect(await passphraseService.decryptWithPassphrase(payload, null)).toBeNull();
    });

    it('still throws when a payload without a passphrase fails to decrypt', async () => {
      const payload = await encryptionService.encrypt(PLAINTEXT);
      const tamperedPayload = { ...payload, authTag: Buffer.alloc(payload.authTag.length) };

      await expect(
        passphraseService.decryptWithPassphrase(tamperedPayload, null),
      ).rejects.toThrow();
    });
  });
});
