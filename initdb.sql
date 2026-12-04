CREATE TABLE links (
    code VARCHAR(20) PRIMARY KEY,
    original_url TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    clicks INTEGER NOT NULL DEFAULT 0,

    CHECK (code ~ '^[a-zA-Z0-9]{3,20}$'),
    CHECK (clicks >= 0)
);