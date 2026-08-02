-- Create activities table for tracking entity changes (audit log / activity log)
CREATE TABLE IF NOT EXISTS activities (
    id UUID PRIMARY KEY,
    entity_id UUID NOT NULL,
    entity_type VARCHAR(255) NOT NULL,
    action VARCHAR(50) NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    procurement_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS activities_entity_id_idx ON activities(entity_id);
CREATE INDEX IF NOT EXISTS activities_entity_type_idx ON activities(entity_type);
CREATE INDEX IF NOT EXISTS activities_procurement_id_idx ON activities(procurement_id);
CREATE INDEX IF NOT EXISTS activities_created_at_idx ON activities(created_at DESC);
