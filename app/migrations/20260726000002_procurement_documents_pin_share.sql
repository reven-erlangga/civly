-- Add pin and share support to procurement_documents
ALTER TABLE procurement_documents ADD COLUMN IF NOT EXISTS is_pinned BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE procurement_documents ADD COLUMN IF NOT EXISTS share_token VARCHAR(64);
ALTER TABLE procurement_documents ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_procurement_documents_pinned ON procurement_documents (procurement_id, is_pinned);
CREATE INDEX IF NOT EXISTS idx_procurement_documents_share ON procurement_documents (share_token) WHERE share_token IS NOT NULL;
