import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  CreateSecretRequestDto,
  CreateSecretResponseDto,
  ViewSecretResponseDto,
} from '../../../shared/src/secretDto';
import { checkSecretAvailability, createSecret, viewSecret } from './secretApi';

const SECRET_ID = '3f8b1c2e-6d4a-4b7e-9c1f-2a5d8e7b6c40';
const UNEXPECTED_ERROR_MESSAGE = 'Something went wrong. Try again.';

const CREATE_REQUEST: CreateSecretRequestDto = {
  content: 'sk-test-api-key',
  maxViews: 1,
  expiresInMinutes: 60,
  allowedIp: null,
  passphrase: null,
};

const CREATE_RESPONSE: CreateSecretResponseDto = {
  id: SECRET_ID,
  maxViews: 1,
  expiresAt: '2026-12-10T13:00:00.000Z',
  revokeKey: 'test-revoke-key',
};

const VIEW_RESPONSE: ViewSecretResponseDto = {
  content: 'sk-test-api-key',
  remainingViews: 0,
};

function createJsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('secretApi', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
  });

  describe('createSecret', () => {
    it('posts the request as JSON and returns the created secret', async () => {
      fetchMock.mockResolvedValue(createJsonResponse(CREATE_RESPONSE, 201));

      const result = await createSecret(CREATE_REQUEST);

      expect(fetchMock).toHaveBeenCalledWith('/api/secrets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(CREATE_REQUEST),
      });
      expect(result).toEqual({ status: 'created', secret: CREATE_RESPONSE });
    });

    it('returns the field errors when the server rejects the request', async () => {
      const errors = { maxViews: 'Views must be a whole number from 1 to 10' };
      fetchMock.mockResolvedValue(createJsonResponse({ errors }, 400));

      const result = await createSecret(CREATE_REQUEST);

      expect(result).toEqual({ status: 'invalid', errors });
    });

    it('returns the rate limit message when too many requests are sent', async () => {
      fetchMock.mockResolvedValue(new Response(null, { status: 429 }));

      const result = await createSecret(CREATE_REQUEST);

      expect(result).toEqual({
        status: 'failed',
        message: 'Too many requests. Wait a few minutes and try again.',
      });
    });

    it('returns a generic message when the network request fails', async () => {
      fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

      const result = await createSecret(CREATE_REQUEST);

      expect(result).toEqual({ status: 'failed', message: UNEXPECTED_ERROR_MESSAGE });
    });
  });

  describe('checkSecretAvailability', () => {
    it('checks the secret without caching and returns available', async () => {
      fetchMock.mockResolvedValue(createJsonResponse({ hasPassphrase: false }, 200));

      const result = await checkSecretAvailability(SECRET_ID);

      expect(fetchMock).toHaveBeenCalledWith(`/api/secrets/${SECRET_ID}/availability`, {
        cache: 'no-store',
      });
      expect(result).toEqual({ status: 'available', hasPassphrase: false });
    });

    it.each([403, 404])('returns not found for status %i', async (status) => {
      fetchMock.mockResolvedValue(new Response(null, { status }));

      const result = await checkSecretAvailability(SECRET_ID);

      expect(result).toEqual({ status: 'notFound' });
    });

    it('returns the unexpected error message for a server error', async () => {
      fetchMock.mockResolvedValue(new Response(null, { status: 500 }));

      const result = await checkSecretAvailability(SECRET_ID);

      expect(result).toEqual({ status: 'failed', message: UNEXPECTED_ERROR_MESSAGE });
    });
  });

  describe('viewSecret', () => {
    it('requests the secret without caching and returns its content', async () => {
      fetchMock.mockResolvedValue(createJsonResponse(VIEW_RESPONSE, 200));

      const result = await viewSecret(SECRET_ID, null);

      expect(fetchMock).toHaveBeenCalledWith(`/api/secrets/${SECRET_ID}/views`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passphrase: null }),
        cache: 'no-store',
      });
      expect(result).toEqual({ status: 'viewed', secret: VIEW_RESPONSE });
    });

    it('encodes the id so it cannot change the request path', async () => {
      fetchMock.mockResolvedValue(new Response(null, { status: 404 }));

      await viewSecret('../other', null);

      expect(fetchMock).toHaveBeenCalledWith('/api/secrets/..%2Fother/views', expect.anything());
    });

    it.each([403, 404])('returns not found for status %i', async (status) => {
      fetchMock.mockResolvedValue(new Response(null, { status }));

      const result = await viewSecret(SECRET_ID, null);

      expect(result).toEqual({ status: 'notFound' });
    });

    it.each([
      [429, 'Too many requests. Wait a few minutes and try again.'],
      [500, UNEXPECTED_ERROR_MESSAGE],
    ])('returns the right message for status %i', async (status, message) => {
      fetchMock.mockResolvedValue(new Response(null, { status }));

      const result = await viewSecret(SECRET_ID, null);

      expect(result).toEqual({ status: 'failed', message });
    });
  });
});
