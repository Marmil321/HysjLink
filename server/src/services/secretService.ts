import type { UUID } from 'node:crypto';
import type { CreateSecretRequestDto } from '../../../shared/src/secretDto.js';
import type { EncryptionService } from '../types/encryption.js';
import type { PassphraseService } from '../types/passphrase.js';
import type {
  CreatedSecret,
  EncryptedPayload,
  Secret,
  SecretAvailability,
  SecretAvailabilityResult,
  SecretRepository,
  SecretService,
  SecretStatus,
  UnavailableResult,
  ViewSecretResult,
} from '../types/secret.js';
import { describeError } from '../utils/describeError.js';
import { isSameIpAddress } from '../utils/ipAddress.js';
import { generateRevokeKey, hashRevokeKey } from '../utils/revokeKey.js';

const UNAVAILABLE_RESULT: ViewSecretResult = { status: 'unavailable' };
const WRONG_PASSPHRASE_RESULT: ViewSecretResult = { status: 'wrongPassphrase' };

type PayloadLookup = { status: 'available'; payload: EncryptedPayload } | UnavailableResult;

interface SecretServiceDependencies {
  secretRepository: SecretRepository;
  encryptionService: EncryptionService;
  passphraseService: PassphraseService;
}

type ViewCounts = Pick<Secret, 'maxViews' | 'viewCount'>;

function countRemainingViews({ maxViews, viewCount }: ViewCounts): number {
  return maxViews - viewCount;
}

export function createSecretService({
  secretRepository,
  encryptionService,
  passphraseService,
}: SecretServiceDependencies): SecretService {
  async function deleteUsedUpSecret(id: UUID): Promise<void> {
    try {
      await secretRepository.deleteSecret(id);
    } catch (error) {
      console.error('Secret deletion failed:', describeError(error));
    }
  }

  async function findAvailability(id: UUID, requesterIp: string): Promise<SecretAvailability> {
    const secret = await secretRepository.findAvailableSecretById(id);
    if (!secret) {
      return 'unavailable';
    }
    if (secret.allowedIp && !isSameIpAddress(secret.allowedIp, requesterIp)) {
      return 'forbidden';
    }
    return 'available';
  }

  async function findViewablePayload(id: UUID, requesterIp: string): Promise<PayloadLookup> {
    const availability = await findAvailability(id, requesterIp);
    if (availability !== 'available') {
      return { status: availability };
    }
    const payload = await secretRepository.findPayloadBySecretId(id);
    if (!payload) {
      return { status: 'unavailable' };
    }
    return { status: 'available', payload };
  }

  return {
    async createSecret(input: CreateSecretRequestDto): Promise<CreatedSecret> {
      const { content, maxViews, expiresInMinutes, allowedIp, passphrase } = input;
      const revokeKey = generateRevokeKey();
      const { id, expiresAt } = await secretRepository.createSecret({
        maxViews,
        expiresInMinutes,
        allowedIp,
        revokeKeyHash: hashRevokeKey(revokeKey),
        ...(await encryptionService.encrypt(content, passphrase)),
      });
      return { id, maxViews, expiresAt, revokeKey };
    },

    async checkSecretAvailability(
      id: UUID,
      requesterIp: string,
    ): Promise<SecretAvailabilityResult> {
      const lookup = await findViewablePayload(id, requesterIp);
      if (lookup.status !== 'available') {
        return lookup;
      }
      return {
        status: 'available',
        hasPassphrase: passphraseService.hasPassphrase(lookup.payload),
      };
    },

    async viewSecret(
      id: UUID,
      requesterIp: string,
      passphrase: string | null,
    ): Promise<ViewSecretResult> {
      const lookup = await findViewablePayload(id, requesterIp);
      if (lookup.status !== 'available') {
        return lookup;
      }

      const content = await passphraseService.decryptWithPassphrase(lookup.payload, passphrase);
      if (content === null) {
        return WRONG_PASSPHRASE_RESULT;
      }

      const consumedSecret = await secretRepository.consumeView(id);
      if (!consumedSecret) {
        return UNAVAILABLE_RESULT;
      }

      const remainingViews = countRemainingViews(consumedSecret);
      if (remainingViews === 0) {
        await deleteUsedUpSecret(id);
      }
      return { status: 'viewed', content, remainingViews };
    },

    async getSecretStatus(id: UUID, revokeKey: string): Promise<SecretStatus | null> {
      const secret = await secretRepository.findAvailableSecretByRevokeKeyHash(
        id,
        hashRevokeKey(revokeKey),
      );
      if (!secret) {
        return null;
      }
      const { maxViews, expiresAt, allowedIp } = secret;
      return {
        maxViews,
        remainingViews: countRemainingViews(secret),
        expiresAt,
        hasIpLock: allowedIp !== null,
      };
    },

    revokeSecret(id: UUID, revokeKey: string): Promise<boolean> {
      return secretRepository.revokeSecret(id, hashRevokeKey(revokeKey));
    },

    deleteUnavailableSecrets(): Promise<number> {
      return secretRepository.deleteUnavailableSecrets();
    },
  };
}
