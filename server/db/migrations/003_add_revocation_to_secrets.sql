-- migrate:up
ALTER TABLE secrets
    ADD COLUMN revoke_key_hash bytea CHECK (octet_length(revoke_key_hash) = 32),
    ADD COLUMN revoked_at timestamptz,
    ADD CONSTRAINT secrets_revoked_at_created_at_check CHECK (revoked_at >= created_at);

-- migrate:down
ALTER TABLE secrets
    DROP CONSTRAINT secrets_revoked_at_created_at_check,
    DROP COLUMN revoked_at,
    DROP COLUMN revoke_key_hash;
