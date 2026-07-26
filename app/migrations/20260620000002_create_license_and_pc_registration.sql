-- Drop old activation tables if they exist
DROP TABLE IF EXISTS activations CASCADE;
DROP TABLE IF EXISTS licenses CASCADE;

-- Create license_keys table
CREATE TABLE IF NOT EXISTS license_keys (
    id UUID PRIMARY KEY,
    project_id UUID NOT NULL REFERENCES procurements(id) ON DELETE CASCADE,
    code VARCHAR(100) UNIQUE NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'active',
    notes TEXT,
    issued_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    last_used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Create registered_pcs table
CREATE TABLE IF NOT EXISTS registered_pcs (
    id UUID PRIMARY KEY,
    license_key_id UUID UNIQUE NOT NULL REFERENCES license_keys(id) ON DELETE CASCADE,
    pc_name VARCHAR(255) NOT NULL,
    device_fingerprint VARCHAR(255) NOT NULL,
    first_seen_at TIMESTAMPTZ DEFAULT NOW(),
    last_seen_at TIMESTAMPTZ DEFAULT NOW(),
    last_ip VARCHAR(45),
    last_app_version VARCHAR(50),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexing
CREATE UNIQUE INDEX IF NOT EXISTS registered_pcs_license_fp_uidx ON registered_pcs (license_key_id, device_fingerprint);
CREATE INDEX IF NOT EXISTS license_keys_project_code_idx ON license_keys (project_id, code);
