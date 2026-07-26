-- Add deleted_at TIMESTAMPTZ column to banners table to support soft delete
ALTER TABLE banners ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
