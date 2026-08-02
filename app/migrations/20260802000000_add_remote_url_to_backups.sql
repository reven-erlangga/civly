-- Add remote URL column to backups for ImageKit remote storage.
ALTER TABLE backups ADD COLUMN IF NOT EXISTS remote_url TEXT;
