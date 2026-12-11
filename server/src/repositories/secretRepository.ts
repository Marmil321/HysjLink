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
  auth_tag AS "authTag"`;

const IS_AVAILABLE = 'view_count < max_views AND expires_at > now()';

export function createSecretRepository(db: DatabaseClient): SecretRepository {
  return {
    async createSecret(newSecret: NewSecret) {
      const { maxViews, expiresInMinutes, allowedIp, encryptedPayload, iv, authTag } = newSecret;
      const { rows } = await db.query<Secret>(
        `WITH inserted_secret AS (
           INSERT INTO secrets (max_views, expires_at, allowed_ip)
           VALUES ($1, now() + make_interval(mins => $2), $3)
           RETURNING ${SECRET_COLUMNS}
         ),
         inserted_payload AS (
           INSERT INTO secret_payloads (secret_id, encrypted_payload, iv, auth_tag)
           SELECT id, $4, $5, $6 FROM inserted_secret
         )
         SELECT * FROM inserted_secret`,
        [maxViews, expiresInMinutes, allowedIp, encryptedPayload, iv, authTag],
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

    async deleteSecret(id: string) {
      await db.query('DELETE FROM secrets WHERE id = $1', [id]);
    },

    async deleteUnavailableSecrets() {
      const { rowCount } = await db.query(`DELETE FROM secrets WHERE NOT (${IS_AVAILABLE})`);
      return rowCount ?? 0;
    },
  };
}
