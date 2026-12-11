import { BlockList, isIP } from 'node:net';
import type { CreateSecretRequestDto } from '../../../shared/src/secretDto.js';
import type { EncryptionService } from '../types/encryption.js';
import type {
  CreatedSecret,
  Secret,
  SecretRepository,
  SecretService,
  ViewSecretResult,
} from '../types/secret.js';

const MILLISECONDS_PER_MINUTE = 60_000;
const UNAVAILABLE_RESULT: ViewSecretResult = { status: 'unavailable' };
const FORBIDDEN_RESULT: ViewSecretResult = { status: 'forbidden' };

interface SecretServiceDependencies {
  secretRepository: SecretRepository;
  encryptionService: EncryptionService;
}

function getIpFamily(ip: string) {
  return isIP(ip) === 4 ? 'ipv4' : 'ipv6';
}

function isSameIpAddress(expectedIp: string, actualIp: string): boolean {
  if (!isIP(expectedIp) || !isIP(actualIp)) {
    return false;
  }
  const expectedAddress = new BlockList();
  expectedAddress.addAddress(expectedIp, getIpFamily(expectedIp));
  return expectedAddress.check(actualIp, getIpFamily(actualIp));
}

function isExpired(secret: Secret): boolean {
  return secret.expiresAt.getTime() <= Date.now();
}

async function tryDeleteSecret(secretRepository: SecretRepository, id: string): Promise<boolean> {
  try {
    await secretRepository.deleteSecret(id);
    return true;
  } catch (error) {
    console.error('Secret deletion failed', error);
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
      const expiresAt = new Date(Date.now() + expiresInMinutes * MILLISECONDS_PER_MINUTE);
      const { id } = await secretRepository.createSecret({
        maxViews,
        expiresAt,
        allowedIp,
        ...encryptionService.encrypt(content),
      });
      return { id, maxViews, expiresAt };
    },

    async viewSecret(id: string, requesterIp: string): Promise<ViewSecretResult> {
      const secret = await secretRepository.findSecretById(id);
      if (!secret || isExpired(secret)) {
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
      const remainingViews = consumedSecret.maxViews - consumedSecret.viewCount;
      if (remainingViews === 0) {
        await tryDeleteSecret(secretRepository, id);
      }
      return { status: 'viewed', content, remainingViews };
    },

    deleteExpiredSecrets(): Promise<number> {
      return secretRepository.deleteExpiredSecrets();
    },
  };
}
