-- Simplified procurement_documents: file_id (imagekit), url, meta JSON

CREATE TABLE IF NOT EXISTS procurement_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    procurement_id UUID NOT NULL REFERENCES procurements(id) ON DELETE CASCADE,
    identity VARCHAR(255),         -- imagekit file_id
    url TEXT NOT NULL,              -- safe URL
    meta JSONB NOT NULL DEFAULT '{}'::jsonb,  -- { file_name, file_size, mime_type }
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_procurement_documents_procurement
    ON procurement_documents (procurement_id);
