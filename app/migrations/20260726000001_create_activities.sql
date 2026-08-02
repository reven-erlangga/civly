-- Create activities table for tracking entity changes (audit log / activity log).
-- The table may already exist from an earlier migration (20260609000002) with a
-- slightly different schema, so we add any missing columns rather than assuming
-- a fresh CREATE TABLE applies.
CREATE TABLE IF NOT EXISTS activities (
    id UUID PRIMARY KEY,
    entity_id UUID NOT NULL,
    entity_type VARCHAR(255) NOT NULL,
    action VARCHAR(50) NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    procurement_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE activities ADD COLUMN IF NOT EXISTS entity_id UUID NOT NULL DEFAULT '00000000-0000-0000-0000-000000000000';
ALTER TABLE activities ADD COLUMN IF NOT EXISTS entity_type VARCHAR(255) NOT NULL DEFAULT '';
ALTER TABLE activities ADD COLUMN IF NOT EXISTS action VARCHAR(50) NOT NULL DEFAULT '';
ALTER TABLE activities ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '';
ALTER TABLE activities ADD COLUMN IF NOT EXISTS procurement_id UUID;
ALTER TABLE activities ALTER COLUMN created_at SET DEFAULT NOW();

CREATE INDEX IF NOT EXISTS activities_entity_id_idx ON activities(entity_id);
CREATE INDEX IF NOT EXISTS activities_entity_type_idx ON activities(entity_type);
CREATE INDEX IF NOT EXISTS activities_procurement_id_idx ON activities(procurement_id);
CREATE INDEX IF NOT EXISTS activities_created_at_idx ON activities(created_at DESC);

