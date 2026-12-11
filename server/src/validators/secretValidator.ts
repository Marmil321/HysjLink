import { isIP } from 'node:net';
import type { CreateSecretValidation } from '../../../shared/src/secretDto.js';
import { validateCreateSecretRequest } from '../../../shared/src/secretValidation.js';

const INVALID_IP_ERROR = 'Enter a valid IP address';

function isAllowedIp(allowedIp: string | null): boolean {
  return allowedIp === null || isIP(allowedIp) !== 0;
}

export function validateCreateSecretBody(body: unknown): CreateSecretValidation {
  const validation = validateCreateSecretRequest(body);
  if (validation.isValid && !isAllowedIp(validation.request.allowedIp)) {
    return { isValid: false, errors: { allowedIp: INVALID_IP_ERROR } };
  }
  return validation;
}
