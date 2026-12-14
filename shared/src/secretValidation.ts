import type {
  CreateSecretErrors,
  CreateSecretRequestDto,
  CreateSecretValidation,
} from './secretDto.js';

export const BYTES_PER_KILOBYTE = 1024;

export const MAX_CONTENT_KILOBYTES = 10;
export const MAX_CONTENT_BYTES = MAX_CONTENT_KILOBYTES * BYTES_PER_KILOBYTE;
export const MIN_VIEW_LIMIT = 1;
export const MAX_VIEW_LIMIT = 10;
export const MIN_EXPIRY_MINUTES = 1;
export const MAX_EXPIRY_MINUTES = 7 * 24 * 60;
export const MIN_PASSPHRASE_LENGTH = 8;
export const MAX_PASSPHRASE_LENGTH = 128;

type CreateSecretField = keyof CreateSecretRequestDto;

interface FieldRule {
  isValid: (value: unknown) => boolean;
  error: string;
}

function isIntegerInRange(value: unknown, min: number, max: number): boolean {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

export function countContentBytes(content: string): number {
  return new TextEncoder().encode(content).length;
}

function isValidContent(value: unknown): boolean {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    countContentBytes(value) <= MAX_CONTENT_BYTES
  );
}

export function isPassphraseWithinMaxLength(value: unknown): value is string | null {
  return value === null || (typeof value === 'string' && value.length <= MAX_PASSPHRASE_LENGTH);
}

function isValidPassphrase(value: unknown): boolean {
  return (
    isPassphraseWithinMaxLength(value) && (value === null || value.length >= MIN_PASSPHRASE_LENGTH)
  );
}

const FIELD_RULES: Record<CreateSecretField, FieldRule> = {
  content: {
    isValid: isValidContent,
    error: `Enter a secret of at most ${MAX_CONTENT_KILOBYTES} KB`,
  },
  maxViews: {
    isValid: (value) => isIntegerInRange(value, MIN_VIEW_LIMIT, MAX_VIEW_LIMIT),
    error: `Views must be a whole number from ${MIN_VIEW_LIMIT} to ${MAX_VIEW_LIMIT}`,
  },
  expiresInMinutes: {
    isValid: (value) => isIntegerInRange(value, MIN_EXPIRY_MINUTES, MAX_EXPIRY_MINUTES),
    error: `Expiry must be a whole number of minutes from ${MIN_EXPIRY_MINUTES} to ${MAX_EXPIRY_MINUTES}`,
  },
  allowedIp: {
    isValid: (value) => value === null || typeof value === 'string',
    error: 'IP address must be text or left empty',
  },
  passphrase: {
    isValid: isValidPassphrase,
    error: `Enter a passphrase of ${MIN_PASSPHRASE_LENGTH} to ${MAX_PASSPHRASE_LENGTH} characters`,
  },
};

const CREATE_SECRET_FIELDS = Object.keys(FIELD_RULES) as CreateSecretField[];

function toRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? { ...value } : {};
}

export function validateCreateSecretRequest(body: unknown): CreateSecretValidation {
  const fields = toRecord(body);
  fields.allowedIp ??= null;
  fields.passphrase ??= null;

  const errors: CreateSecretErrors = {};
  for (const field of CREATE_SECRET_FIELDS) {
    const { isValid, error } = FIELD_RULES[field];
    if (!isValid(fields[field])) {
      errors[field] = error;
    }
  }
  if (Object.keys(errors).length > 0) {
    return { isValid: false, errors };
  }

  const { content, maxViews, expiresInMinutes, allowedIp, passphrase } =
    fields as CreateSecretRequestDto;
  return {
    isValid: true,
    request: { content, maxViews, expiresInMinutes, allowedIp, passphrase },
  };
}
