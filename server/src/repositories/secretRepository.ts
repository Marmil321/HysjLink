import type { DatabaseClient } from '../db/pool.js';
import type { NewSecret, Secret, SecretRepository, SecretWithPayload } from '../types/secret.js';

const SECRET_COLUMNS = `
  id,
  max_views AS "maxViews",
  view_count AS "viewCount",
  expires_at AS "expiresAt",
  allowed_ip AS "allowedIp",
  created_at AS "createdAt"`;

const PAYLOAD_COLUMNS = `
  encrypted_payload AS "encryptedPayload",
  iv,
  auth_tag AS "authTag",
  passphrase_salt AS "passphraseSalt"`;

const IS_WITHIN_LIMITS = 'view_count < max_views AND expires_at > now()';
const IS_AVAILABLE = `${IS_WITHIN_LIMITS} AND revoked_at IS NULL`;

export function createSecretRepository(db: DatabaseClient): SecretRepository {
  return {
    async createSecret(newSecret: NewSecret) {
      const {
        maxViews,
        expiresInMinutes,
        allowedIp,
        revokeKeyHash,
        encryptedPayload,
        iv,
        authTag,
        passphraseSalt,
      } = newSecret;
      const { rows } = await db.query<Secret>(
        `WITH inserted_secret AS (
           INSERT INTO secrets (max_views, expires_at, allowed_ip, revoke_key_hash)
           VALUES ($1, now() + make_interval(mins => $2), $3, $4)
           RETURNING ${SECRET_COLUMNS}
         ),
         inserted_payload AS (
           INSERT INTO secret_payloads (secret_id, encrypted_payload, iv, auth_tag, passphrase_salt)
           SELECT id, $5, $6, $7, $8 FROM inserted_secret
         )
         SELECT * FROM inserted_secret`,
        [
          maxViews,
          expiresInMinutes,
          allowedIp,
          revokeKeyHash,
          encryptedPayload,
          iv,
          authTag,
          passphraseSalt,
        ],
      );
      return rows[0];
    },

    async findAvailableSecretById(id: string) {
      const { rows } = await db.query<Secret>(
        `SELECT ${SECRET_COLUMNS} FROM secrets WHERE id = $1 AND ${IS_AVAILABLE}`,
        [id],
      );
      return rows[0] ?? null;
    },

    async findAvailableSecretWithPayloadById(id: string) {
      const { rows } = await db.query<SecretWithPayload>(
        `SELECT ${SECRET_COLUMNS}, ${PAYLOAD_COLUMNS}
         FROM secrets
         JOIN secret_payloads ON secret_payloads.secret_id = secrets.id
         WHERE secrets.id = $1 AND ${IS_AVAILABLE}`,
        [id],
      );
      return rows[0] ?? null;
    },

    async findAvailableSecretByRevokeKeyHash(id: string, revokeKeyHash: Buffer) {
      const { rows } = await db.query<Secret>(
        `SELECT ${SECRET_COLUMNS}
         FROM secrets
         WHERE id = $1 AND revoke_key_hash = $2 AND ${IS_AVAILABLE}`,
        [id, revokeKeyHash],
      );
      return rows[0] ?? null;
    },

    async consumeView(id: string) {
      const { rows } = await db.query<SecretWithPayload>(
        `WITH consumed_secret AS (
           UPDATE secrets
           SET view_count = view_count + 1
           WHERE id = $1 AND ${IS_AVAILABLE}
           RETURNING ${SECRET_COLUMNS}
         )
         SELECT consumed_secret.*, ${PAYLOAD_COLUMNS}
         FROM consumed_secret
         JOIN secret_payloads ON secret_payloads.secret_id = consumed_secret.id`,
        [id],
      );
      return rows[0] ?? null;
    },

    async revokeSecret(id: string, revokeKeyHash: Buffer) {
      const { rowCount } = await db.query(
        `WITH revoked_secret AS (
           UPDATE secrets
           SET revoked_at = now(), allowed_ip = NULL
           WHERE id = $1 AND revoke_key_hash = $2 AND ${IS_AVAILABLE}
           RETURNING id
         ),
         deleted_payload AS (
           DELETE FROM secret_payloads
           WHERE secret_id IN (SELECT id FROM revoked_secret)
         )
         SELECT id FROM revoked_secret`,
        [id, revokeKeyHash],
      );
      return rowCount === 1;
    },

    async deleteSecret(id: string) {
      await db.query('DELETE FROM secrets WHERE id = $1', [id]);
    },

    async deleteUnavailableSecrets() {
      const { rowCount } = await db.query(`DELETE FROM secrets WHERE NOT (${IS_WITHIN_LIMITS})`);
      return rowCount ?? 0;
    },
  };
}
