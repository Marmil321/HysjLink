import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EncryptionService } from '../types/encryption.js';
import type {
  EncryptedPayload,
  Secret,
  SecretRepository,
  SecretService,
  SecretWithPayload,
} from '../types/secret.js';
import { createSecretService } from './secretService.js';

const MILLISECONDS_PER_MINUTE = 60_000;
const NOW = new Date('2026-12-09T12:00:00.000Z');
const SECRET_ID = '3f8b1c2e-6d4a-4b7e-9c1f-2a5d8e7b6c40';
const PLAINTEXT = 'sk-test-api-key';
const ALLOWED_IP = '203.0.113.7';
const OTHER_IP = '198.51.100.23';
const EXPIRES_IN_MINUTES = 60;
const EXPECTED_EXPIRES_AT = new Date(NOW.getTime() + EXPIRES_IN_MINUTES * MILLISECONDS_PER_MINUTE);

const ENCRYPTED_PAYLOAD: EncryptedPayload = {
  encryptedPayload: Buffer.from('ciphertext'),
  iv: Buffer.alloc(12),
  authTag: Buffer.alloc(16),
};

function buildSecret(overrides: Partial<Secret> = {}): Secret {
  return {
    id: SECRET_ID,
    maxViews: 3,
    viewCount: 0,
    expiresAt: EXPECTED_EXPIRES_AT,
    allowedIp: null,
    createdAt: NOW,
    ...overrides,
  };
}

function buildConsumedSecret(overrides: Partial<Secret> = {}): SecretWithPayload {
  return { ...buildSecret({ viewCount: 1, ...overrides }), ...ENCRYPTED_PAYLOAD };
}

function createFakeSecretRepository() {
  return {
    createSecret: vi.fn<SecretRepository['createSecret']>(),
    findSecretById: vi.fn<SecretRepository['findSecretById']>(),
    consumeView: vi.fn<SecretRepository['consumeView']>(),
    deleteSecret: vi.fn<SecretRepository['deleteSecret']>(),
    deleteExpiredSecrets: vi.fn<SecretRepository['deleteExpiredSecrets']>(),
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
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    secretRepository = createFakeSecretRepository();
    encryptionService = createFakeEncryptionService();
    secretService = createSecretService({ secretRepository, encryptionService });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('createSecret', () => {
    it('stores the encrypted content with the view limit, expiry and IP lock', async () => {
      secretRepository.createSecret.mockResolvedValue(buildSecret({ allowedIp: ALLOWED_IP }));

      const createdSecret = await secretService.createSecret({
        content: PLAINTEXT,
        maxViews: 3,
        expiresInMinutes: EXPIRES_IN_MINUTES,
        allowedIp: ALLOWED_IP,
      });

      expect(encryptionService.encrypt).toHaveBeenCalledWith(PLAINTEXT);
      expect(secretRepository.createSecret).toHaveBeenCalledWith({
        maxViews: 3,
        expiresAt: EXPECTED_EXPIRES_AT,
        allowedIp: ALLOWED_IP,
        ...ENCRYPTED_PAYLOAD,
      });
      expect(createdSecret).toEqual({
        id: SECRET_ID,
        maxViews: 3,
        expiresAt: EXPECTED_EXPIRES_AT,
      });
    });
  });

  describe('viewSecret', () => {
    it('returns unavailable when the secret does not exist', async () => {
      secretRepository.findSecretById.mockResolvedValue(null);

      const result = await secretService.viewSecret(SECRET_ID, OTHER_IP);

      expect(result).toEqual({ status: 'unavailable' });
      expect(secretRepository.consumeView).not.toHaveBeenCalled();
    });

    it('returns forbidden without using a view when the IP does not match', async () => {
      secretRepository.findSecretById.mockResolvedValue(buildSecret({ allowedIp: ALLOWED_IP }));

      const result = await secretService.viewSecret(SECRET_ID, OTHER_IP);

      expect(result).toEqual({ status: 'forbidden' });
      expect(secretRepository.consumeView).not.toHaveBeenCalled();
    });

    it('returns unavailable instead of forbidden when an IP-locked secret has expired', async () => {
      secretRepository.findSecretById.mockResolvedValue(
        buildSecret({ allowedIp: ALLOWED_IP, expiresAt: NOW }),
      );

      const result = await secretService.viewSecret(SECRET_ID, OTHER_IP);

      expect(result).toEqual({ status: 'unavailable' });
      expect(secretRepository.consumeView).not.toHaveBeenCalled();
    });

    it('returns forbidden when the requester IP is missing', async () => {
      secretRepository.findSecretById.mockResolvedValue(buildSecret({ allowedIp: ALLOWED_IP }));

      const result = await secretService.viewSecret(SECRET_ID, '');

      expect(result).toEqual({ status: 'forbidden' });
      expect(secretRepository.consumeView).not.toHaveBeenCalled();
    });

    it.each([
      ['an IPv4 address', ALLOWED_IP],
      ['an IPv4-mapped IPv6 address', `::ffff:${ALLOWED_IP}`],
    ])('allows the locked IP when it arrives as %s', async (_label, requesterIp) => {
      secretRepository.findSecretById.mockResolvedValue(buildSecret({ allowedIp: ALLOWED_IP }));
      secretRepository.consumeView.mockResolvedValue(
        buildConsumedSecret({ allowedIp: ALLOWED_IP }),
      );

      const result = await secretService.viewSecret(SECRET_ID, requesterIp);

      expect(result).toEqual({ status: 'viewed', content: PLAINTEXT, remainingViews: 2 });
    });

    it('returns unavailable when the secret is expired or out of views', async () => {
      secretRepository.findSecretById.mockResolvedValue(buildSecret());
      secretRepository.consumeView.mockResolvedValue(null);

      const result = await secretService.viewSecret(SECRET_ID, OTHER_IP);

      expect(result).toEqual({ status: 'unavailable' });
      expect(encryptionService.decrypt).not.toHaveBeenCalled();
    });

    it('decrypts the content and keeps the secret while views remain', async () => {
      const consumedSecret = buildConsumedSecret({ maxViews: 3, viewCount: 1 });
      secretRepository.findSecretById.mockResolvedValue(buildSecret());
      secretRepository.consumeView.mockResolvedValue(consumedSecret);

      const result = await secretService.viewSecret(SECRET_ID, OTHER_IP);

      expect(encryptionService.decrypt).toHaveBeenCalledWith(consumedSecret);
      expect(result).toEqual({ status: 'viewed', content: PLAINTEXT, remainingViews: 2 });
      expect(secretRepository.deleteSecret).not.toHaveBeenCalled();
    });

    it('deletes the secret after its last view', async () => {
      secretRepository.findSecretById.mockResolvedValue(buildSecret({ maxViews: 1 }));
      secretRepository.consumeView.mockResolvedValue(
        buildConsumedSecret({ maxViews: 1, viewCount: 1 }),
      );

      const result = await secretService.viewSecret(SECRET_ID, OTHER_IP);

      expect(result).toEqual({ status: 'viewed', content: PLAINTEXT, remainingViews: 0 });
      expect(secretRepository.deleteSecret).toHaveBeenCalledWith(SECRET_ID);
    });

    it('still returns the content when deleting after the last view fails', async () => {
      secretRepository.findSecretById.mockResolvedValue(buildSecret({ maxViews: 1 }));
      secretRepository.consumeView.mockResolvedValue(
        buildConsumedSecret({ maxViews: 1, viewCount: 1 }),
      );
      secretRepository.deleteSecret.mockRejectedValue(new Error('connection lost'));

      const result = await secretService.viewSecret(SECRET_ID, OTHER_IP);

      expect(result).toEqual({ status: 'viewed', content: PLAINTEXT, remainingViews: 0 });
      expect(secretRepository.deleteSecret).toHaveBeenCalledWith(SECRET_ID);
    });
  });

  describe('deleteExpiredSecrets', () => {
    it('returns how many expired secrets were deleted', async () => {
      secretRepository.deleteExpiredSecrets.mockResolvedValue(2);

      const deletedCount = await secretService.deleteExpiredSecrets();

      expect(deletedCount).toBe(2);
    });
  });
});
