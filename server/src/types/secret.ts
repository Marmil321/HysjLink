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
