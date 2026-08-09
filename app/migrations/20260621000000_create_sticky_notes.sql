-- Create sticky_notes table (per-PC fingerprint, no license dependency)
CREATE TABLE IF NOT EXISTS sticky_notes (
    id UUID PRIMARY KEY,
    pc_fingerprint VARCHAR(512) NOT NULL,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    color VARCHAR(50),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS sticky_notes_fp_idx ON sticky_notes(pc_fingerprint);
