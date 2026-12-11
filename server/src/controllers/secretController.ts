import type {
  CreateSecretResponseDto,
  RevokeSecretRequestDto,
  ViewSecretResponseDto,
} from '../../../shared/src/secretDto.js';
import type { SecretController, SecretService } from '../types/secret.js';
import { validateCreateSecretBody } from '../validators/secretValidator.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function createSecretController(secretService: SecretService): SecretController {
  return {
    async createSecret(req, res) {
      const validation = validateCreateSecretBody(req.body);
      if (!validation.isValid) {
        res.status(400).json({ errors: validation.errors });
        return;
      }

      const { id, maxViews, expiresAt, revokeKey } = await secretService.createSecret(
        validation.request,
      );
      const response: CreateSecretResponseDto = {
        id,
        maxViews,
        expiresAt: expiresAt.toISOString(),
        revokeKey,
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

    async revokeSecret(req, res) {
      const { id } = req.params;
      if (!UUID_PATTERN.test(id)) {
        res.sendStatus(404);
        return;
      }
      const { revokeKey }: Partial<RevokeSecretRequestDto> = req.body ?? {};
      if (typeof revokeKey !== 'string') {
        res.sendStatus(400);
        return;
      }

      const isRevoked = await secretService.revokeSecret(id, revokeKey);
      res.sendStatus(isRevoked ? 204 : 404);
    },
  };
}
