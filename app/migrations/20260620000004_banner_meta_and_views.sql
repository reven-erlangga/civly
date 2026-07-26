-- Add meta JSONB column to banners for dynamic config (showOnce, priority, etc.)
ALTER TABLE banners ADD COLUMN IF NOT EXISTS meta JSONB NOT NULL DEFAULT '{}';

-- Banner view tracking for showOnce feature
CREATE TABLE IF NOT EXISTS banner_views (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    banner_id UUID NOT NULL REFERENCES banners(id) ON DELETE CASCADE,
    device_fingerprint VARCHAR(255) NOT NULL,
    viewed_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (banner_id, device_fingerprint)
);

CREATE INDEX IF NOT EXISTS banner_views_banner_fp_idx ON banner_views (banner_id, device_fingerprint);
