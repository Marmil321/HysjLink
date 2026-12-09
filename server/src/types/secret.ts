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
}

export type SecretWithPayload = Secret & EncryptedPayload;

export type NewSecret = Pick<Secret, 'maxViews' | 'expiresAt' | 'allowedIp'> & EncryptedPayload;

export interface SecretRepository {
  createSecret(newSecret: NewSecret): Promise<Secret>;
  findSecretById(id: string): Promise<Secret | null>;
  consumeView(id: string): Promise<SecretWithPayload | null>;
  deleteSecret(id: string): Promise<void>;
  deleteExpiredSecrets(): Promise<number>;
}

export type CreatedSecret = Pick<Secret, 'id' | 'maxViews' | 'expiresAt'>;

export type ViewSecretResult =
  | { status: 'viewed'; content: string; remainingViews: number }
  | { status: 'unavailable' }
  | { status: 'forbidden' };

export interface SecretService {
  createSecret(input: CreateSecretRequestDto): Promise<CreatedSecret>;
  viewSecret(id: string, requesterIp: string): Promise<ViewSecretResult>;
  deleteExpiredSecrets(): Promise<number>;
}

export interface SecretController {
  createSecret: RequestHandler;
  viewSecret: RequestHandler<{ id: string }>;
}
