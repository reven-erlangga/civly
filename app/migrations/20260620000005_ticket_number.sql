-- Add ticket_number column and daily sequence table
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS ticket_number VARCHAR(50) UNIQUE;

-- Sequence table for daily auto-increment: TKT-YYYYMMDD-XXXX
CREATE TABLE IF NOT EXISTS ticket_number_seq (
    date_key DATE PRIMARY KEY,
    last_number INTEGER NOT NULL DEFAULT 0
);

-- Index for faster lookups
CREATE INDEX IF NOT EXISTS idx_tickets_ticket_number ON tickets (ticket_number);

-- Backfill existing tickets with generated numbers
WITH numbered_tickets AS (
    SELECT id, 
           'TKT-' || TO_CHAR(created_at, 'YYYYMMDD') || '-' || LPAD(ROW_NUMBER() OVER (PARTITION BY DATE(created_at) ORDER BY created_at)::TEXT, 4, '0') as gen_number
    FROM tickets
    WHERE ticket_number IS NULL AND created_at IS NOT NULL
)
UPDATE tickets
SET ticket_number = numbered_tickets.gen_number
FROM numbered_tickets
WHERE tickets.id = numbered_tickets.id;

-- Sync sequence table with backfilled numbers to avoid collision with seed data
INSERT INTO ticket_number_seq (date_key, last_number)
SELECT DATE(created_at), COUNT(*)
FROM tickets
WHERE created_at IS NOT NULL
GROUP BY DATE(created_at)
ON CONFLICT (date_key) DO UPDATE SET last_number = GREATEST(ticket_number_seq.last_number, EXCLUDED.last_number);
