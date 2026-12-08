-- migrate:up
CREATE TABLE secret_payloads (
    secret_id uuid PRIMARY KEY REFERENCES secrets (id) ON DELETE CASCADE,
    encrypted_payload bytea NOT NULL,
    iv bytea NOT NULL CHECK (octet_length(iv) = 12),
    auth_tag bytea NOT NULL CHECK (octet_length(auth_tag) = 16)
);

-- migrate:down
DROP TABLE secret_payloads;
