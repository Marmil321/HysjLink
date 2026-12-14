export type CreateSecretRequestDto = {
  content: string;
  maxViews: number;
  expiresInMinutes: number;
  allowedIp: string | null;
  passphrase: string | null;
};

export type CreateSecretResponseDto = {
  id: string;
  maxViews: number;
  expiresAt: string;
  revokeKey: string;
};

export type RevokeSecretRequestDto = {
  revokeKey: string;
};

export type SecretStatusResponseDto = {
  maxViews: number;
  remainingViews: number;
  expiresAt: string;
  hasIpLock: boolean;
};

export type SecretAvailabilityResponseDto = {
  hasPassphrase: boolean;
};

export type ViewSecretRequestDto = {
  passphrase: string | null;
};

export type ViewSecretResponseDto = {
  content: string;
  remainingViews: number;
};

export type CreateSecretErrors = Partial<Record<keyof CreateSecretRequestDto, string>>;

export type CreateSecretValidation =
  | { isValid: true; request: CreateSecretRequestDto }
  | { isValid: false; errors: CreateSecretErrors };
