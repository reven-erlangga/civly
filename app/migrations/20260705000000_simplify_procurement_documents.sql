-- Simplified procurement_documents: file_id (imagekit), url, meta JSON.
-- The table may already exist from an earlier migration (20260620000006) with an
-- older schema, so add/replace columns rather than assuming a fresh CREATE applies.
CREATE TABLE IF NOT EXISTS procurement_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    procurement_id UUID NOT NULL REFERENCES procurements(id) ON DELETE CASCADE,
    identity VARCHAR(255),         -- imagekit file_id
    url TEXT NOT NULL,              -- safe URL
    meta JSONB NOT NULL DEFAULT '{}'::jsonb,  -- { file_name, file_size, mime_type }
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE procurement_documents ADD COLUMN IF NOT EXISTS identity VARCHAR(255);
ALTER TABLE procurement_documents ADD COLUMN IF NOT EXISTS url TEXT;
ALTER TABLE procurement_documents ADD COLUMN IF NOT EXISTS meta JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE procurement_documents DROP COLUMN IF EXISTS document_name;
ALTER TABLE procurement_documents DROP COLUMN IF EXISTS document_type;
ALTER TABLE procurement_documents DROP COLUMN IF EXISTS file_url;
ALTER TABLE procurement_documents DROP COLUMN IF EXISTS file_size;
ALTER TABLE procurement_documents DROP COLUMN IF EXISTS mime_type;
ALTER TABLE procurement_documents DROP COLUMN IF EXISTS uploaded_by;

CREATE INDEX IF NOT EXISTS idx_procurement_documents_procurement
    ON procurement_documents (procurement_id);
