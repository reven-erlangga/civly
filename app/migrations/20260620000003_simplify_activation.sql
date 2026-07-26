-- Simplify activation: merge registered_pcs into license_keys, drop project_id FK.
-- 1 app = 1 PC. Admin assigns pc_name + licensee_name at generation time.

DROP TABLE IF EXISTS registered_pcs CASCADE;

DROP INDEX IF EXISTS license_keys_project_code_idx;

ALTER TABLE license_keys
    DROP CONSTRAINT IF EXISTS license_keys_project_id_fkey,
    DROP COLUMN IF EXISTS project_id;

ALTER TABLE license_keys
    ADD COLUMN IF NOT EXISTS pc_name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS licensee_name VARCHAR(255),
    ADD COLUMN IF NOT EXISTS device_fingerprint VARCHAR(255),
    ADD COLUMN IF NOT EXISTS first_seen_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS last_ip VARCHAR(45),
    ADD COLUMN IF NOT EXISTS last_app_version VARCHAR(50);

CREATE INDEX IF NOT EXISTS license_keys_code_idx ON license_keys (code);
CREATE INDEX IF NOT EXISTS license_keys_device_fp_idx ON license_keys (device_fingerprint) WHERE device_fingerprint IS NOT NULL;
