-- migrate:up
ALTER TABLE secret_payloads
    ADD COLUMN passphrase_salt bytea CHECK (octet_length(passphrase_salt) = 16);

-- migrate:down
ALTER TABLE secret_payloads
    DROP COLUMN passphrase_salt;
