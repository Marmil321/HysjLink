import type { RequestHandler } from 'express';
import type { CreateSecretRequestDto } from '../../../shared/src/secretDto.js';

export interface Secret {
  id: string;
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
  findAvailableSecretById(id: string): Promise<Secret | null>;
  findAvailableSecretWithPayloadById(id: string): Promise<SecretWithPayload | null>;
  findAvailableSecretByRevokeKeyHash(id: string, revokeKeyHash: Buffer): Promise<Secret | null>;
  consumeView(id: string): Promise<SecretWithPayload | null>;
  revokeSecret(id: string, revokeKeyHash: Buffer): Promise<boolean>;
  deleteSecret(id: string): Promise<void>;
  deleteUnavailableSecrets(): Promise<number>;
}

export type CreatedSecret = Pick<Secret, 'id' | 'maxViews' | 'expiresAt'> & { revokeKey: string };

export type SecretStatus = Pick<Secret, 'maxViews' | 'expiresAt'> & {
  remainingViews: number;
  hasIpLock: boolean;
};

export type SecretAvailability = 'available' | 'unavailable' | 'forbidden';

export type ViewSecretResult =
  | { status: 'viewed'; content: string; remainingViews: number }
  | { status: Exclude<SecretAvailability, 'available'> };

export interface SecretService {
  createSecret(input: CreateSecretRequestDto): Promise<CreatedSecret>;
  checkSecretAvailability(id: string, requesterIp: string): Promise<SecretAvailability>;
  viewSecret(id: string, requesterIp: string): Promise<ViewSecretResult>;
  getSecretStatus(id: string, revokeKey: string): Promise<SecretStatus | null>;
  revokeSecret(id: string, revokeKey: string): Promise<boolean>;
  deleteUnavailableSecrets(): Promise<number>;
}

export interface SecretController {
  createSecret: RequestHandler;
  checkSecretAvailability: RequestHandler<{ id: string }>;
  viewSecret: RequestHandler<{ id: string }>;
  getSecretStatus: RequestHandler<{ id: string }>;
  revokeSecret: RequestHandler<{ id: string }>;
}
