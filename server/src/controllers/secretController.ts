import { isIP } from 'node:net';
import type {
  CreateSecretResponseDto,
  ViewSecretResponseDto,
} from '../../../shared/src/secretDto.js';
import { validateCreateSecretRequest } from '../../../shared/src/secretValidation.js';
import type { SecretController, SecretService } from '../types/secret.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const INVALID_IP_ERROR = 'Enter a valid IP address';

export function createSecretController(secretService: SecretService): SecretController {
  return {
    async createSecret(req, res) {
      const validation = validateCreateSecretRequest(req.body);
      if (!validation.isValid) {
        res.status(400).json({ errors: validation.errors });
        return;
      }

      const { request } = validation;
      if (request.allowedIp !== null && !isIP(request.allowedIp)) {
        res.status(400).json({ errors: { allowedIp: INVALID_IP_ERROR } });
        return;
      }

      const { id, maxViews, expiresAt } = await secretService.createSecret(request);
      const response: CreateSecretResponseDto = {
        id,
        maxViews,
        expiresAt: expiresAt.toISOString(),
      };
      res.status(201).json(response);
    },

    async viewSecret(req, res) {
      res.set('Cache-Control', 'no-store');
      const { id } = req.params;
      if (!UUID_PATTERN.test(id)) {
        res.sendStatus(404);
        return;
      }

      const result = await secretService.viewSecret(id, req.ip ?? '');
      if (result.status === 'forbidden') {
        res.sendStatus(403);
        return;
      }
      if (result.status === 'unavailable') {
        res.sendStatus(404);
        return;
      }

      const { content, remainingViews } = result;
      const response: ViewSecretResponseDto = { content, remainingViews };
      res.json(response);
    },
  };
}
