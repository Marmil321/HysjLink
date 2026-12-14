import type { UUID } from 'node:crypto';
import type { RequestHandler } from 'express';
import type { CreateSecretRequestDto } from '../../../shared/src/secretDto.js';

export interface Secret {
  id: UUID;
  maxViews: number;
  viewCount: number;
  expiresAt: Date;
  allowedIp: string | null;
  createdAt: Date;
}

export interface EncryptedPayload {
  encryptedPayload: Buffer;
  iv: Buffer;
  authTag: Buffer;
  passphraseSalt: Buffer | null;
}

export type SecretWithPayload = Secret & EncryptedPayload;

export type NewSecret = Pick<
  CreateSecretRequestDto,
  'maxViews' | 'expiresInMinutes' | 'allowedIp'
> &
  EncryptedPayload & { revokeKeyHash: Buffer };

export interface SecretRepository {
  createSecret(newSecret: NewSecret): Promise<Secret>;
  findAvailableSecretById(id: UUID): Promise<Secret | null>;
  findPayloadBySecretId(secretId: UUID): Promise<EncryptedPayload | null>;
  findAvailableSecretByRevokeKeyHash(id: UUID, revokeKeyHash: Buffer): Promise<Secret | null>;
  consumeView(id: UUID): Promise<SecretWithPayload | null>;
  revokeSecret(id: UUID, revokeKeyHash: Buffer): Promise<boolean>;
  deleteSecret(id: UUID): Promise<void>;
  deleteUnavailableSecrets(): Promise<number>;
}

export type CreatedSecret = Pick<Secret, 'id' | 'maxViews' | 'expiresAt'> & { revokeKey: string };

export type SecretStatus = Pick<Secret, 'maxViews' | 'expiresAt'> & {
  remainingViews: number;
  hasIpLock: boolean;
};

export type SecretAvailability = 'available' | 'unavailable' | 'forbidden';

export type UnavailableResult = { status: Exclude<SecretAvailability, 'available'> };

export type SecretAvailabilityResult =
  { status: 'available'; hasPassphrase: boolean } | UnavailableResult;

export type ViewSecretResult =
  | { status: 'viewed'; content: string; remainingViews: number }
  | { status: 'wrongPassphrase' }
  | UnavailableResult;

export interface SecretService {
  createSecret(input: CreateSecretRequestDto): Promise<CreatedSecret>;
  checkSecretAvailability(id: UUID, requesterIp: string): Promise<SecretAvailabilityResult>;
  viewSecret(id: UUID, requesterIp: string, passphrase: string | null): Promise<ViewSecretResult>;
  getSecretStatus(id: UUID, revokeKey: string): Promise<SecretStatus | null>;
  revokeSecret(id: UUID, revokeKey: string): Promise<boolean>;
  deleteUnavailableSecrets(): Promise<number>;
}

export interface SecretController {
  createSecret: RequestHandler;
  checkSecretAvailability: RequestHandler<{ id: string }>;
  viewSecret: RequestHandler<{ id: string }>;
  getSecretStatus: RequestHandler<{ id: string }>;
  revokeSecret: RequestHandler<{ id: string }>;
}
