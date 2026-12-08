-- migrate:up
CREATE TABLE secrets (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    max_views integer NOT NULL DEFAULT 1 CHECK (max_views >= 1),
    view_count integer NOT NULL DEFAULT 0 CHECK (view_count >= 0),
    expires_at timestamptz NOT NULL,
    allowed_ip inet CHECK (
        masklen(allowed_ip) = CASE WHEN family(allowed_ip) = 4 THEN 32 ELSE 128 END
    ),
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT secrets_view_count_max_views_check CHECK (view_count <= max_views),
    CONSTRAINT secrets_expires_at_created_at_check CHECK (expires_at > created_at)
);

CREATE INDEX idx_secrets_expires_at ON secrets (expires_at);

-- migrate:down
DROP TABLE secrets;
