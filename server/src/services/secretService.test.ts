import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CreateSecretRequestDto } from '../../../shared/src/secretDto.js';
import type { EncryptionService } from '../types/encryption.js';
import type { EncryptedPayload, Secret, SecretRepository, SecretService } from '../types/secret.js';
import { createPassphraseService } from './passphraseService.js';
import { createSecretService } from './secretService.js';

const NOW = new Date('2026-12-09T12:00:00.000Z');
const SECRET_ID = '3f8b1c2e-6d4a-4b7e-9c1f-2a5d8e7b6c40';
const PLAINTEXT = 'sk-test-api-key';
const ALLOWED_IP = '203.0.113.7';
const OTHER_IP = '198.51.100.23';
const EXPIRES_IN_MINUTES = 60;
const EXPIRES_AT = new Date('2026-12-09T13:00:00.000Z');
const REVOKE_KEY = 'test-revoke-key';

const CREATE_REQUEST: CreateSecretRequestDto = {
  content: PLAINTEXT,
  maxViews: 3,
  expiresInMinutes: EXPIRES_IN_MINUTES,
  allowedIp: ALLOWED_IP,
  passphrase: null,
};

const ENCRYPTED_PAYLOAD: EncryptedPayload = {
  encryptedPayload: Buffer.from('ciphertext'),
  iv: Buffer.alloc(12),
  authTag: Buffer.alloc(16),
  passphraseSalt: null,
};

const PROTECTED_PAYLOAD: EncryptedPayload = {
  ...ENCRYPTED_PAYLOAD,
  passphraseSalt: Buffer.alloc(16),
};

const PASSPHRASE = 'correct horse battery staple';

function hashWithSha256(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

function buildSecret(overrides: Partial<Secret> = {}): Secret {
  return {
    id: SECRET_ID,
    maxViews: 3,
    viewCount: 0,
    expiresAt: EXPIRES_AT,
    allowedIp: null,
    createdAt: NOW,
    ...overrides,
  };
}

function buildConsumedSecret(overrides: Partial<Secret> = {}): Secret {
  return buildSecret({ viewCount: 1, ...overrides });
}

function createFakeSecretRepository() {
  return {
    createSecret: vi.fn<SecretRepository['createSecret']>(),
    findAvailableSecretById: vi.fn<SecretRepository['findAvailableSecretById']>(),
    findPayloadBySecretId: vi.fn<SecretRepository['findPayloadBySecretId']>(
      async () => ENCRYPTED_PAYLOAD,
    ),
    findAvailableSecretByRevokeKeyHash:
      vi.fn<SecretRepository['findAvailableSecretByRevokeKeyHash']>(),
    consumeView: vi.fn<SecretRepository['consumeView']>(),
    revokeSecret: vi.fn<SecretRepository['revokeSecret']>(),
    deleteSecret: vi.fn<SecretRepository['deleteSecret']>(),
    deleteUnavailableSecrets: vi.fn<SecretRepository['deleteUnavailableSecrets']>(),
  } satisfies SecretRepository;
}

function createFakeEncryptionService() {
  return {
    encrypt: vi.fn<EncryptionService['encrypt']>(() => ENCRYPTED_PAYLOAD),
    decrypt: vi.fn<EncryptionService['decrypt']>(() => PLAINTEXT),
  } satisfies EncryptionService;
}

describe('secretService', () => {
  let secretRepository: ReturnType<typeof createFakeSecretRepository>;
  let encryptionService: ReturnType<typeof createFakeEncryptionService>;
  let secretService: SecretService;

  beforeEach(() => {
    secretRepository = createFakeSecretRepository();
    encryptionService = createFakeEncryptionService();
    secretService = createSecretService({
      secretRepository,
      encryptionService,
      passphraseService: createPassphraseService(encryptionService),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('createSecret', () => {
    it('stores the encrypted content with the view limit, expiry and IP lock', async () => {
      secretRepository.createSecret.mockResolvedValue(buildSecret({ allowedIp: ALLOWED_IP }));

      const createdSecret = await secretService.createSecret(CREATE_REQUEST);

      expect(encryptionService.encrypt).toHaveBeenCalledWith(PLAINTEXT, null);
      expect(secretRepository.createSecret).toHaveBeenCalledWith({
        maxViews: 3,
        expiresInMinutes: EXPIRES_IN_MINUTES,
        allowedIp: ALLOWED_IP,
        revokeKeyHash: expect.any(Buffer),
        ...ENCRYPTED_PAYLOAD,
      });
      expect(createdSecret).toEqual({
        id: SECRET_ID,
        maxViews: 3,
        expiresAt: EXPIRES_AT,
        revokeKey: expect.any(String),
      });
    });

    it('stores only the hash of the revoke key it returns', async () => {
      secretRepository.createSecret.mockResolvedValue(buildSecret());

      const { revokeKey } = await secretService.createSecret(CREATE_REQUEST);

      const [{ revokeKeyHash }] = secretRepository.createSecret.mock.calls[0];
      expect(revokeKeyHash).toEqual(hashWithSha256(revokeKey));
    });

    it('creates a different revoke key for each secret', async () => {
      secretRepository.createSecret.mockResolvedValue(buildSecret());

      const firstSecret = await secretService.createSecret(CREATE_REQUEST);
      const secondSecret = await secretService.createSecret(CREATE_REQUEST);

      expect(firstSecret.revokeKey).not.toBe(secondSecret.revokeKey);
    });
  });

  describe('checkSecretAvailability', () => {
    it('returns unavailable when the secret is missing, expired or out of views', async () => {
      secretRepository.findAvailableSecretById.mockResolvedValue(null);

      const availability = await secretService.checkSecretAvailability(SECRET_ID, OTHER_IP);

      expect(availability).toEqual({ status: 'unavailable' });
    });

    it('returns forbidden when the IP does not match', async () => {
      secretRepository.findAvailableSecretById.mockResolvedValue(
        buildSecret({ allowedIp: ALLOWED_IP }),
      );

      const availability = await secretService.checkSecretAvailability(SECRET_ID, OTHER_IP);

      expect(availability).toEqual({ status: 'forbidden' });
    });

    it.each([
      ['has no IP lock', null, OTHER_IP],
      ['is locked to the requester IP', ALLOWED_IP, ALLOWED_IP],
    ])('returns available when the secret %s', async (_label, allowedIp, requesterIp) => {
      secretRepository.findAvailableSecretById.mockResolvedValue(buildSecret({ allowedIp }));

      const availability = await secretService.checkSecretAvailability(SECRET_ID, requesterIp);

      expect(availability).toEqual({ status: 'available', hasPassphrase: false });
    });

    it('tells the requester when the secret needs a passphrase', async () => {
      secretRepository.findAvailableSecretById.mockResolvedValue(buildSecret());
      secretRepository.findPayloadBySecretId.mockResolvedValue(PROTECTED_PAYLOAD);

      const availability = await secretService.checkSecretAvailability(SECRET_ID, OTHER_IP);

      expect(availability).toEqual({ status: 'available', hasPassphrase: true });
    });

    it('never uses a view or decrypts the content', async () => {
      secretRepository.findAvailableSecretById.mockResolvedValue(buildSecret());

      await secretService.checkSecretAvailability(SECRET_ID, OTHER_IP);

      expect(secretRepository.consumeView).not.toHaveBeenCalled();
      expect(encryptionService.decrypt).not.toHaveBeenCalled();
    });
  });

  describe('viewSecret', () => {
    it('returns unavailable when the secret is missing, expired or out of views', async () => {
      secretRepository.findAvailableSecretById.mockResolvedValue(null);

      const result = await secretService.viewSecret(SECRET_ID, OTHER_IP, null);

      expect(result).toEqual({ status: 'unavailable' });
      expect(secretRepository.consumeView).not.toHaveBeenCalled();
    });

    it('returns forbidden without using a view when the IP does not match', async () => {
      secretRepository.findAvailableSecretById.mockResolvedValue(
        buildSecret({ allowedIp: ALLOWED_IP }),
      );

      const result = await secretService.viewSecret(SECRET_ID, OTHER_IP, null);

      expect(result).toEqual({ status: 'forbidden' });
      expect(secretRepository.consumeView).not.toHaveBeenCalled();
    });

    it('returns forbidden when the requester IP is missing', async () => {
      secretRepository.findAvailableSecretById.mockResolvedValue(
        buildSecret({ allowedIp: ALLOWED_IP }),
      );

      const result = await secretService.viewSecret(SECRET_ID, '', null);

      expect(result).toEqual({ status: 'forbidden' });
      expect(secretRepository.consumeView).not.toHaveBeenCalled();
    });

    it.each([
      ['an IPv4 address', ALLOWED_IP],
      ['an IPv4-mapped IPv6 address', `::ffff:${ALLOWED_IP}`],
    ])('allows the locked IP when it arrives as %s', async (_label, requesterIp) => {
      secretRepository.findAvailableSecretById.mockResolvedValue(
        buildSecret({ allowedIp: ALLOWED_IP }),
      );
      secretRepository.consumeView.mockResolvedValue(
        buildConsumedSecret({ allowedIp: ALLOWED_IP }),
      );

      const result = await secretService.viewSecret(SECRET_ID, requesterIp, null);

      expect(result).toEqual({ status: 'viewed', content: PLAINTEXT, remainingViews: 2 });
    });

    it('returns unavailable when the secret is expired or out of views', async () => {
      secretRepository.findAvailableSecretById.mockResolvedValue(buildSecret());
      secretRepository.consumeView.mockResolvedValue(null);

      const result = await secretService.viewSecret(SECRET_ID, OTHER_IP, null);

      expect(result).toEqual({ status: 'unavailable' });
    });

    it('decrypts the content and keeps the secret while views remain', async () => {
      secretRepository.findAvailableSecretById.mockResolvedValue(buildSecret({ maxViews: 3 }));
      secretRepository.consumeView.mockResolvedValue(
        buildConsumedSecret({ maxViews: 3, viewCount: 1 }),
      );

      const result = await secretService.viewSecret(SECRET_ID, OTHER_IP, null);

      expect(encryptionService.decrypt).toHaveBeenCalledWith(ENCRYPTED_PAYLOAD);
      expect(result).toEqual({ status: 'viewed', content: PLAINTEXT, remainingViews: 2 });
      expect(secretRepository.deleteSecret).not.toHaveBeenCalled();
    });

    it.each([
      ['a wrong passphrase', 'wrong horse battery staple'],
      ['no passphrase', null],
    ])('returns wrongPassphrase without using a view for %s', async (_label, passphrase) => {
      secretRepository.findAvailableSecretById.mockResolvedValue(buildSecret());
      secretRepository.findPayloadBySecretId.mockResolvedValue(PROTECTED_PAYLOAD);
      encryptionService.decrypt.mockImplementation(() => {
        throw new Error('Unsupported state or unable to authenticate data');
      });

      const result = await secretService.viewSecret(SECRET_ID, OTHER_IP, passphrase);

      expect(result).toEqual({ status: 'wrongPassphrase' });
      expect(secretRepository.consumeView).not.toHaveBeenCalled();
    });

    it('decrypts a protected secret with the given passphrase and uses a view', async () => {
      secretRepository.findAvailableSecretById.mockResolvedValue(buildSecret());
      secretRepository.findPayloadBySecretId.mockResolvedValue(PROTECTED_PAYLOAD);
      secretRepository.consumeView.mockResolvedValue(buildConsumedSecret());

      const result = await secretService.viewSecret(SECRET_ID, OTHER_IP, PASSPHRASE);

      expect(encryptionService.decrypt).toHaveBeenCalledWith(PROTECTED_PAYLOAD, PASSPHRASE);
      expect(result).toEqual({ status: 'viewed', content: PLAINTEXT, remainingViews: 2 });
    });

    it('deletes the secret after its last view', async () => {
      secretRepository.findAvailableSecretById.mockResolvedValue(buildSecret({ maxViews: 1 }));
      secretRepository.consumeView.mockResolvedValue(
        buildConsumedSecret({ maxViews: 1, viewCount: 1 }),
      );

      const result = await secretService.viewSecret(SECRET_ID, OTHER_IP, null);

      expect(result).toEqual({ status: 'viewed', content: PLAINTEXT, remainingViews: 0 });
      expect(secretRepository.deleteSecret).toHaveBeenCalledWith(SECRET_ID);
    });

    it('still returns the content when deleting after the last view fails', async () => {
      secretRepository.findAvailableSecretById.mockResolvedValue(buildSecret({ maxViews: 1 }));
      secretRepository.consumeView.mockResolvedValue(
        buildConsumedSecret({ maxViews: 1, viewCount: 1 }),
      );
      secretRepository.deleteSecret.mockRejectedValue(new Error('connection lost'));
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

      const result = await secretService.viewSecret(SECRET_ID, OTHER_IP, null);

      expect(result).toEqual({ status: 'viewed', content: PLAINTEXT, remainingViews: 0 });
      expect(secretRepository.deleteSecret).toHaveBeenCalledWith(SECRET_ID);
      expect(consoleError).toHaveBeenCalledWith('Secret deletion failed:', 'Error');
    });
  });

  describe('revokeSecret', () => {
    it('revokes the secret by the hash of the revoke key, not the key itself', async () => {
      secretRepository.revokeSecret.mockResolvedValue(true);

      const isRevoked = await secretService.revokeSecret(SECRET_ID, REVOKE_KEY);

      expect(isRevoked).toBe(true);
      expect(secretRepository.revokeSecret).toHaveBeenCalledWith(
        SECRET_ID,
        hashWithSha256(REVOKE_KEY),
      );
    });

    it('returns false when no available secret matches the id and revoke key', async () => {
      secretRepository.revokeSecret.mockResolvedValue(false);

      const isRevoked = await secretService.revokeSecret(SECRET_ID, REVOKE_KEY);

      expect(isRevoked).toBe(false);
    });
  });

  describe('deleteUnavailableSecrets', () => {
    it('returns how many unavailable secrets were deleted', async () => {
      secretRepository.deleteUnavailableSecrets.mockResolvedValue(2);

      const deletedCount = await secretService.deleteUnavailableSecrets();

      expect(deletedCount).toBe(2);
    });
  });
});
