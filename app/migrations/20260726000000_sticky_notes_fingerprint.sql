-- Refactor sticky_notes: change license_key_id (FK to license_keys) to pc_fingerprint (VARCHAR)
-- so sticky notes are stored per PC fingerprint instead of per license.

ALTER TABLE sticky_notes DROP CONSTRAINT IF EXISTS sticky_notes_license_key_id_fkey;
DROP INDEX IF EXISTS sticky_notes_lk_id_idx;

ALTER TABLE sticky_notes RENAME COLUMN license_key_id TO pc_fingerprint;
ALTER TABLE sticky_notes ALTER COLUMN pc_fingerprint TYPE VARCHAR(512) USING pc_fingerprint::TEXT;

CREATE INDEX IF NOT EXISTS sticky_notes_fp_idx ON sticky_notes(pc_fingerprint);
