import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import type { EncryptedPayload } from '../types/secret.js';
import { createEncryptionService } from './encryptionService.js';

const KEY_LENGTH_BYTES = 32;
const IV_LENGTH_BYTES = 12;
const AUTH_TAG_LENGTH_BYTES = 16;
const PLAINTEXT = 'sk-test-api-key æøå 🔑';

function createKey(): Buffer {
  return randomBytes(KEY_LENGTH_BYTES);
}

function flipFirstByte(buffer: Buffer): Buffer {
  const tamperedBuffer = Buffer.from(buffer);
  tamperedBuffer[0] ^= 0xff;
  return tamperedBuffer;
}

describe('encryptionService', () => {
  it('decrypts back to the original text', async () => {
    const encryptionService = createEncryptionService(createKey());

    const payload = await encryptionService.encrypt(PLAINTEXT);

    expect(await encryptionService.decrypt(payload)).toBe(PLAINTEXT);
  });

  it('never stores the plaintext in the encrypted payload', async () => {
    const encryptionService = createEncryptionService(createKey());

    const { encryptedPayload } = await encryptionService.encrypt(PLAINTEXT);

    expect(encryptedPayload.includes(Buffer.from(PLAINTEXT, 'utf8'))).toBe(false);
  });

  it('produces an IV and auth tag of the expected length', async () => {
    const encryptionService = createEncryptionService(createKey());

    const { iv, authTag } = await encryptionService.encrypt(PLAINTEXT);

    expect(iv).toHaveLength(IV_LENGTH_BYTES);
    expect(authTag).toHaveLength(AUTH_TAG_LENGTH_BYTES);
  });

  it('uses a new IV each time, so the same text encrypts differently', async () => {
    const encryptionService = createEncryptionService(createKey());

    const firstPayload = await encryptionService.encrypt(PLAINTEXT);
    const secondPayload = await encryptionService.encrypt(PLAINTEXT);

    expect(firstPayload.iv.equals(secondPayload.iv)).toBe(false);
    expect(firstPayload.encryptedPayload.equals(secondPayload.encryptedPayload)).toBe(false);
  });

  it.each<[string, Exclude<keyof EncryptedPayload, 'passphraseSalt'>]>([
    ['encrypted payload', 'encryptedPayload'],
    ['IV', 'iv'],
    ['auth tag', 'authTag'],
  ])('rejects a payload whose %s was tampered with', async (_label, field) => {
    const encryptionService = createEncryptionService(createKey());
    const payload = await encryptionService.encrypt(PLAINTEXT);

    const tamperedPayload = { ...payload, [field]: flipFirstByte(payload[field]) };

    await expect(encryptionService.decrypt(tamperedPayload)).rejects.toThrow();
  });

  it('rejects decryption with a different key', async () => {
    const payload = await createEncryptionService(createKey()).encrypt(PLAINTEXT);

    await expect(createEncryptionService(createKey()).decrypt(payload)).rejects.toThrow();
  });

  it.each([KEY_LENGTH_BYTES - 1, KEY_LENGTH_BYTES + 1])(
    'refuses a key of %i bytes',
    (keyLength) => {
      expect(() => createEncryptionService(randomBytes(keyLength))).toThrow(
        `Encryption key must be ${KEY_LENGTH_BYTES} bytes`,
      );
    },
  );
});
