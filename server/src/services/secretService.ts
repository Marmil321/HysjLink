import type { CreateSecretRequestDto } from '../../../shared/src/secretDto.js';
import type { EncryptionService } from '../types/encryption.js';
import type {
  CreatedSecret,
  Secret,
  SecretRepository,
  SecretService,
  SecretStatus,
  ViewSecretResult,
} from '../types/secret.js';
import { describeError } from '../utils/describeError.js';
import { isSameIpAddress } from '../utils/ipAddress.js';
import { generateRevokeKey, hashRevokeKey } from '../utils/revokeKey.js';

const UNAVAILABLE_RESULT: ViewSecretResult = { status: 'unavailable' };
const FORBIDDEN_RESULT: ViewSecretResult = { status: 'forbidden' };

interface SecretServiceDependencies {
  secretRepository: SecretRepository;
  encryptionService: EncryptionService;
}

function countRemainingViews({ maxViews, viewCount }: Pick<Secret, 'maxViews' | 'viewCount'>) {
  return maxViews - viewCount;
}

async function tryDeleteSecret(secretRepository: SecretRepository, id: string): Promise<boolean> {
  try {
    await secretRepository.deleteSecret(id);
    return true;
  } catch (error) {
    console.error('Secret deletion failed:', describeError(error));
    return false;
  }
}

export function createSecretService({
  secretRepository,
  encryptionService,
}: SecretServiceDependencies): SecretService {
  return {
    async createSecret(input: CreateSecretRequestDto): Promise<CreatedSecret> {
      const { content, maxViews, expiresInMinutes, allowedIp } = input;
      const revokeKey = generateRevokeKey();
      const { id, expiresAt } = await secretRepository.createSecret({
        maxViews,
        expiresInMinutes,
        allowedIp,
        revokeKeyHash: hashRevokeKey(revokeKey),
        ...encryptionService.encrypt(content),
      });
      return { id, maxViews, expiresAt, revokeKey };
    },

    async viewSecret(id: string, requesterIp: string): Promise<ViewSecretResult> {
      const secret = await secretRepository.findAvailableSecretById(id);
      if (!secret) {
        return UNAVAILABLE_RESULT;
      }
      if (secret.allowedIp && !isSameIpAddress(secret.allowedIp, requesterIp)) {
        return FORBIDDEN_RESULT;
      }

      const consumedSecret = await secretRepository.consumeView(id);
      if (!consumedSecret) {
        return UNAVAILABLE_RESULT;
      }

      const content = encryptionService.decrypt(consumedSecret);
      const remainingViews = countRemainingViews(consumedSecret);
      if (remainingViews === 0) {
        await tryDeleteSecret(secretRepository, id);
      }
      return { status: 'viewed', content, remainingViews };
    },

    async getSecretStatus(id: string, revokeKey: string): Promise<SecretStatus | null> {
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

    revokeSecret(id: string, revokeKey: string): Promise<boolean> {
      return secretRepository.revokeSecret(id, hashRevokeKey(revokeKey));
    },

    deleteUnavailableSecrets(): Promise<number> {
      return secretRepository.deleteUnavailableSecrets();
    },
  };
}
