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

export interface CreateSecretInput {
  content: string;
  maxViews: number;
  expiresInMinutes: number;
  allowedIp: string | null;
}

export type CreatedSecret = Pick<Secret, 'id' | 'maxViews' | 'expiresAt'>;

export type ViewSecretResult =
  | { status: 'viewed'; content: string; remainingViews: number }
  | { status: 'unavailable' }
  | { status: 'forbidden' };
