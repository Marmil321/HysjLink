import type { UUID } from 'node:crypto';
import type {
  CreateSecretResponseDto,
  RevokeSecretRequestDto,
  SecretAvailabilityResponseDto,
  SecretStatusResponseDto,
  ViewSecretRequestDto,
  ViewSecretResponseDto,
} from '../../../shared/src/secretDto.js';
import type { SecretController, SecretService, ViewSecretResult } from '../types/secret.js';
import { validateCreateSecretBody } from '../validators/secretValidator.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BEARER_TOKEN_PATTERN = /^Bearer (\S+)$/;

type FailedViewStatus = Exclude<ViewSecretResult['status'], 'viewed'>;

const HTTP_STATUS_BY_FAILED_VIEW: Record<FailedViewStatus, number> = {
  unavailable: 404,
  forbidden: 403,
  wrongPassphrase: 401,
};

function isUuid(value: string): value is UUID {
  return UUID_PATTERN.test(value);
}

function readBearerToken(authorizationHeader: string | undefined): string | null {
  return authorizationHeader?.match(BEARER_TOKEN_PATTERN)?.[1] ?? null;
}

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

    async checkSecretAvailability(req, res) {
      res.set('Cache-Control', 'no-store');
      const { id } = req.params;
      if (!isUuid(id)) {
        res.sendStatus(404);
        return;
      }

      const availability = await secretService.checkSecretAvailability(id, req.ip ?? '');
      if (availability.status !== 'available') {
        res.sendStatus(HTTP_STATUS_BY_FAILED_VIEW[availability.status]);
        return;
      }

      const response: SecretAvailabilityResponseDto = {
        hasPassphrase: availability.hasPassphrase,
      };
      res.json(response);
    },

    async viewSecret(req, res) {
      res.set('Cache-Control', 'no-store');
      const { id } = req.params;
      if (!isUuid(id)) {
        res.sendStatus(404);
        return;
      }

      const { passphrase = null }: Partial<ViewSecretRequestDto> = req.body ?? {};
      if (passphrase !== null && typeof passphrase !== 'string') {
        res.sendStatus(400);
        return;
      }

      const result = await secretService.viewSecret(id, req.ip ?? '', passphrase);
      if (result.status !== 'viewed') {
        res.sendStatus(HTTP_STATUS_BY_FAILED_VIEW[result.status]);
        return;
      }

      const { content, remainingViews } = result;
      const response: ViewSecretResponseDto = { content, remainingViews };
      res.json(response);
    },

    async getSecretStatus(req, res) {
      res.set('Cache-Control', 'no-store');
      const { id } = req.params;
      if (!isUuid(id)) {
        res.sendStatus(404);
        return;
      }
      const revokeKey = readBearerToken(req.get('Authorization'));
      if (!revokeKey) {
        res.sendStatus(401);
        return;
      }

      const status = await secretService.getSecretStatus(id, revokeKey);
      if (!status) {
        res.sendStatus(404);
        return;
      }

      const { maxViews, remainingViews, expiresAt, hasIpLock } = status;
      const response: SecretStatusResponseDto = {
        maxViews,
        remainingViews,
        expiresAt: expiresAt.toISOString(),
        hasIpLock,
      };
      res.json(response);
    },

    async revokeSecret(req, res) {
      const { id } = req.params;
      if (!isUuid(id)) {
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
