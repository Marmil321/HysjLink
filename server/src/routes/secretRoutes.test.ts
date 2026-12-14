import { createHash } from 'node:crypto';
import { once } from 'node:events';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Router } from 'express';
import type { RequestHandler } from 'express';
import type { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type {
  CreateSecretRequestDto,
  CreateSecretResponseDto,
  RevokeSecretRequestDto,
  ViewSecretRequestDto,
  ViewSecretResponseDto,
} from '../../../shared/src/secretDto.js';
import { MAX_PASSPHRASE_LENGTH } from '../../../shared/src/secretValidation.js';
import { createApp } from '../app.js';
import { loadServerConfig } from '../config/serverConfig.js';
import { createSecretController } from '../controllers/secretController.js';
import { createPool } from '../db/pool.js';
import { createSecretRepository } from '../repositories/secretRepository.js';
import { createEncryptionService } from '../services/encryptionService.js';
import { createPassphraseService } from '../services/passphraseService.js';
import { createSecretService } from '../services/secretService.js';
import { createSecretRoutes } from './secretRoutes.js';

const ENV_FILE_PATH = new URL('../../../.env', import.meta.url);
const LOOPBACK_IP = '127.0.0.1';
const OTHER_IP = '203.0.113.7';
const UNKNOWN_SECRET_ID = '3f8b1c2e-6d4a-4b7e-9c1f-2a5d8e7b6c40';
const PLAINTEXT = 'sk-integration-test-key';
const PASSPHRASE = 'correct horse battery staple';
const WRONG_PASSPHRASE = 'wrong horse battery staple';

const allowEveryRequest: RequestHandler = (_req, _res, next) => next();

const DEFAULT_CREATE_REQUEST: CreateSecretRequestDto = {
  content: PLAINTEXT,
  maxViews: 1,
  expiresInMinutes: 60,
  allowedIp: null,
  passphrase: null,
};

describe('secret routes', () => {
  let pool: Pool;
  let server: Server;
  let baseUrl: string;
  const createdSecretIds: string[] = [];

  beforeAll(async () => {
    process.loadEnvFile(ENV_FILE_PATH);
    const { databaseUrl, encryptionKey } = loadServerConfig(process.env);
    pool = createPool(databaseUrl);

    const encryptionService = createEncryptionService(encryptionKey);
    const secretService = createSecretService({
      secretRepository: createSecretRepository(pool),
      encryptionService,
      passphraseService: createPassphraseService(encryptionService),
    });
    const secretRoutes = createSecretRoutes(
      createSecretController(secretService),
      allowEveryRequest,
    );

    server = createApp(secretRoutes, Router(), 0).listen(0, LOOPBACK_IP);
    await once(server, 'listening');
    const { port } = server.address() as AddressInfo;
    baseUrl = `http://${LOOPBACK_IP}:${port}/api/secrets`;
  });

  afterAll(async () => {
    await pool.query('DELETE FROM secrets WHERE id = ANY($1)', [createdSecretIds]);
    await pool.end();
    server.close();
  });

  function postSecret(body: unknown): Promise<Response> {
    return fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  async function createSecret(
    overrides: Partial<CreateSecretRequestDto> = {},
  ): Promise<CreateSecretResponseDto> {
    const response = await postSecret({ ...DEFAULT_CREATE_REQUEST, ...overrides });
    expect(response.status).toBe(201);
    const secret: CreateSecretResponseDto = await response.json();
    createdSecretIds.push(secret.id);
    return secret;
  }

  function checkSecretAvailability(id: string): Promise<Response> {
    return fetch(`${baseUrl}/${id}/availability`);
  }

  async function findViewCount(id: string): Promise<number> {
    const { rows } = await pool.query<{ viewCount: number }>(
      'SELECT view_count AS "viewCount" FROM secrets WHERE id = $1',
      [id],
    );
    return rows[0].viewCount;
  }

  function viewSecret(id: string, passphrase: string | null = null): Promise<Response> {
    const request: ViewSecretRequestDto = { passphrase };
    return fetch(`${baseUrl}/${id}/views`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
  }

  function revokeSecret(id: string, body: Partial<RevokeSecretRequestDto>): Promise<Response> {
    return fetch(`${baseUrl}/${id}/revocations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  async function findRevocationState(id: string) {
    const { rows } = await pool.query<{
      revokeKeyHash: Buffer;
      isRevoked: boolean;
      hasPayload: boolean;
    }>(
      `SELECT
         revoke_key_hash AS "revokeKeyHash",
         revoked_at IS NOT NULL AS "isRevoked",
         EXISTS (SELECT 1 FROM secret_payloads WHERE secret_id = secrets.id) AS "hasPayload"
       FROM secrets
       WHERE id = $1`,
      [id],
    );
    return rows[0];
  }

  describe('POST /api/secrets', () => {
    it('creates a secret with a random UUID and stores only the encrypted content', async () => {
      const secret = await createSecret({ maxViews: 3 });

      expect(secret.id).toMatch(/^[0-9a-f-]{36}$/);
      expect(secret.maxViews).toBe(3);
      const { rows } = await pool.query<{ encryptedPayload: Buffer }>(
        'SELECT encrypted_payload AS "encryptedPayload" FROM secret_payloads WHERE secret_id = $1',
        [secret.id],
      );
      expect(rows[0].encryptedPayload.toString()).not.toContain(PLAINTEXT);
    });

    it('rejects an invalid request with field errors', async () => {
      const response = await postSecret({ content: '', maxViews: 0, expiresInMinutes: 60 });

      expect(response.status).toBe(400);
      const { errors } = await response.json();
      expect(Object.keys(errors)).toEqual(['content', 'maxViews']);
    });

    it('rejects an IP lock that is not a valid IP address', async () => {
      const response = await postSecret({ ...DEFAULT_CREATE_REQUEST, allowedIp: 'not-an-ip' });

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ errors: { allowedIp: 'Enter a valid IP address' } });
    });

    it('rejects a passphrase that is too short', async () => {
      const response = await postSecret({ ...DEFAULT_CREATE_REQUEST, passphrase: 'short' });

      expect(response.status).toBe(400);
      const { errors } = await response.json();
      expect(Object.keys(errors)).toEqual(['passphrase']);
    });
  });

  describe('GET /api/secrets/:id/availability', () => {
    it('returns 200 without using a view when the secret can be opened', async () => {
      const { id } = await createSecret({ allowedIp: LOOPBACK_IP });

      const response = await checkSecretAvailability(id);

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ hasPassphrase: false });
      expect(response.headers.get('Cache-Control')).toBe('no-store');
      expect(await findViewCount(id)).toBe(0);
    });

    it('tells the requester when the secret needs a passphrase', async () => {
      const { id } = await createSecret({ passphrase: PASSPHRASE });

      const response = await checkSecretAvailability(id);

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ hasPassphrase: true });
    });

    it('returns 403 when the requester IP does not match', async () => {
      const { id } = await createSecret({ allowedIp: OTHER_IP });

      const response = await checkSecretAvailability(id);

      expect(response.status).toBe(403);
    });

    it('returns 404 once the secret has been opened for the last time', async () => {
      const { id } = await createSecret({ maxViews: 1 });
      await viewSecret(id);

      const response = await checkSecretAvailability(id);

      expect(response.status).toBe(404);
    });

    it.each([
      ['an id that is not a UUID', 'not-a-uuid'],
      ['an unknown UUID', UNKNOWN_SECRET_ID],
    ])('returns 404 for %s', async (_label, id) => {
      const response = await checkSecretAvailability(id);

      expect(response.status).toBe(404);
    });
  });

  describe('POST /api/secrets/:id/views', () => {
    it('returns the decrypted content and the remaining views', async () => {
      const { id } = await createSecret({ maxViews: 2 });

      const response = await viewSecret(id);

      expect(response.status).toBe(200);
      expect(response.headers.get('Cache-Control')).toBe('no-store');
      const body: ViewSecretResponseDto = await response.json();
      expect(body).toEqual({ content: PLAINTEXT, remainingViews: 1 });
    });

    it('deletes the secret after the last view so it cannot be opened again', async () => {
      const { id } = await createSecret({ maxViews: 1 });

      expect((await viewSecret(id)).status).toBe(200);
      expect((await viewSecret(id)).status).toBe(404);
      const { rowCount } = await pool.query('SELECT 1 FROM secrets WHERE id = $1', [id]);
      expect(rowCount).toBe(0);
    });

    it.each([
      ['an expired secret', null],
      ['an expired secret locked to another IP', OTHER_IP],
    ])('returns 404 for %s', async (_label, allowedIp) => {
      const { id } = await createSecret({ allowedIp });
      await pool.query(
        `UPDATE secrets
         SET created_at = now() - interval '2 hours', expires_at = now() - interval '1 hour'
         WHERE id = $1`,
        [id],
      );

      const response = await viewSecret(id);

      expect(response.status).toBe(404);
    });

    it('opens a secret locked to the requester IP', async () => {
      const { id } = await createSecret({ allowedIp: LOOPBACK_IP });

      const response = await viewSecret(id);

      expect(response.status).toBe(200);
    });

    it('returns 403 without using a view when the requester IP does not match', async () => {
      const { id } = await createSecret({ allowedIp: OTHER_IP });

      const response = await viewSecret(id);

      expect(response.status).toBe(403);
      expect(await findViewCount(id)).toBe(0);
    });

    it.each([
      ['a wrong passphrase', WRONG_PASSPHRASE],
      ['no passphrase', null],
    ])('returns 401 without using a view for %s', async (_label, passphrase) => {
      const { id } = await createSecret({ passphrase: PASSPHRASE });

      const response = await viewSecret(id, passphrase);

      expect(response.status).toBe(401);
      expect(await findViewCount(id)).toBe(0);
    });

    it('opens a protected secret with the right passphrase after a wrong try', async () => {
      const { id } = await createSecret({ maxViews: 2, passphrase: PASSPHRASE });
      await viewSecret(id, WRONG_PASSPHRASE);

      const response = await viewSecret(id, PASSPHRASE);

      expect(response.status).toBe(200);
      const body: ViewSecretResponseDto = await response.json();
      expect(body).toEqual({ content: PLAINTEXT, remainingViews: 1 });
    });

    it.each([
      ['not text', 42],
      ['too long', 'x'.repeat(MAX_PASSPHRASE_LENGTH + 1)],
    ])('returns 400 when the passphrase is %s', async (_label, passphrase) => {
      const response = await fetch(`${baseUrl}/${UNKNOWN_SECRET_ID}/views`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passphrase }),
      });

      expect(response.status).toBe(400);
    });

    it.each([
      ['an id that is not a UUID', 'not-a-uuid'],
      ['an unknown UUID', UNKNOWN_SECRET_ID],
    ])('returns 404 for %s', async (_label, id) => {
      const response = await viewSecret(id);

      expect(response.status).toBe(404);
    });
  });

  describe('POST /api/secrets/:id/revocations', () => {
    it('stores only the hash of the revoke key returned on creation', async () => {
      const { id, revokeKey } = await createSecret();

      const { revokeKeyHash } = await findRevocationState(id);

      expect(revokeKeyHash).toEqual(createHash('sha256').update(revokeKey).digest());
    });

    it('revokes the secret, deletes its content and blocks further views', async () => {
      const { id, revokeKey } = await createSecret({ maxViews: 2 });

      const response = await revokeSecret(id, { revokeKey });

      expect(response.status).toBe(204);
      expect(await findRevocationState(id)).toMatchObject({ isRevoked: true, hasPayload: false });
      expect((await viewSecret(id)).status).toBe(404);
      expect((await revokeSecret(id, { revokeKey })).status).toBe(404);
    });

    it('returns 404 and keeps the secret when the revoke key is wrong', async () => {
      const { id } = await createSecret();

      const response = await revokeSecret(id, { revokeKey: 'wrong-revoke-key' });

      expect(response.status).toBe(404);
      expect(await findRevocationState(id)).toMatchObject({ isRevoked: false, hasPayload: true });
    });

    it('returns 400 when the revoke key is missing', async () => {
      const response = await revokeSecret(UNKNOWN_SECRET_ID, {});

      expect(response.status).toBe(400);
    });

    it('returns 404 for an id that is not a UUID', async () => {
      const response = await revokeSecret('not-a-uuid', { revokeKey: 'any-revoke-key' });

      expect(response.status).toBe(404);
    });
  });
});
