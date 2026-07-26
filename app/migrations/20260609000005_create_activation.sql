CREATE TABLE IF NOT EXISTS licenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    license_key VARCHAR(512) UNIQUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS activations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    license_id UUID NOT NULL REFERENCES licenses(id) ON DELETE CASCADE,
    fingerprint VARCHAR(255) UNIQUE NOT NULL,
    meta JSONB NOT NULL DEFAULT '{}'::jsonb,
    activated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS settings (
    key VARCHAR(255) PRIMARY KEY,
    "group" VARCHAR(255) NOT NULL,
    value TEXT NOT NULL,
    type VARCHAR(50) NOT NULL
);

-- Seed subscription expiration date 1 year from now
INSERT INTO settings (key, "group", value, type)
VALUES ('activation.up_to', 'subscription', (NOW() + INTERVAL '1 year')::TEXT, 'date')
ON CONFLICT (key) DO NOTHING;
