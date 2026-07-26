-- Create refresh_tokens table for JWT-based token auth
-- Each activation creates a refresh token tied to the license + device fingerprint

CREATE TABLE IF NOT EXISTS refresh_tokens (
    id UUID PRIMARY KEY,
    license_key_id UUID NOT NULL REFERENCES license_keys(id) ON DELETE CASCADE,
    token_hash VARCHAR(64) NOT NULL,       -- SHA-256 of the raw refresh token
    device_fingerprint TEXT NOT NULL,        -- bound FP at time of issuance
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    revoked_at TIMESTAMPTZ                  -- null = active, set = consumed
);

CREATE INDEX IF NOT EXISTS refresh_tokens_hash_idx ON refresh_tokens (token_hash);
CREATE INDEX IF NOT EXISTS refresh_tokens_license_idx ON refresh_tokens (license_key_id);
