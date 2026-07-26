-- Create enums for tickets (idempotent)
DO $$ BEGIN
    CREATE TYPE ticket_status AS ENUM ('open', 'in_progress', 'resolved', 'closed');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE ticket_priority AS ENUM ('low', 'medium', 'high', 'critical');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create tickets table
CREATE TABLE IF NOT EXISTS tickets (
    id UUID PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    attachment_asset_ids UUID[] NOT NULL DEFAULT '{}',
    status ticket_status NOT NULL DEFAULT 'open',
    priority ticket_priority NOT NULL DEFAULT 'medium',
    company_id UUID REFERENCES companies(id) ON DELETE SET NULL,
    created_by VARCHAR(255) NOT NULL DEFAULT 'system',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for common query patterns
CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);
CREATE INDEX IF NOT EXISTS idx_tickets_priority ON tickets(priority);
CREATE INDEX IF NOT EXISTS idx_tickets_created_at ON tickets(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tickets_attachment_asset_ids ON tickets USING GIN (attachment_asset_ids);

-- Seed data: sample tickets
INSERT INTO tickets (id, title, description, status, priority, company_id, created_by) VALUES
    ('d0000000-0000-0000-0000-000000000001', 'Server downtime on production', 'Production server unresponsive since 08:00 AM. All services affected. Need immediate investigation.', 'open', 'critical', 'a0000000-0000-0000-0000-000000000001', 'erlangga'),
    ('d0000000-0000-0000-0000-000000000002', 'Email delivery failure', 'Outgoing emails from the CRM module are not being delivered to external recipients.', 'in_progress', 'high', 'a0000000-0000-0000-0000-000000000001', 'siti'),
    ('d0000000-0000-0000-0000-000000000003', 'Invoice PDF generation error', 'PDF export of invoices produces corrupted files. Screenshot attached.', 'open', 'medium', 'a0000000-0000-0000-0000-000000000002', 'budi'),
    ('d0000000-0000-0000-0000-000000000004', 'Dashboard loading slow', 'Main dashboard takes >10 seconds to load. Suspect unoptimized queries.', 'in_progress', 'medium', NULL, 'admin'),
    ('d0000000-0000-0000-0000-000000000005', 'User registration form validation', 'Phone field accepts non-numeric characters. Needs proper client-side validation.', 'resolved', 'low', 'a0000000-0000-0000-0000-000000000003', 'rudi'),
    ('d0000000-0000-0000-0000-000000000006', 'Data export timeout', 'Exporting >10000 records causes request timeout. Need pagination or async export.', 'open', 'high', 'a0000000-0000-0000-0000-000000000002', 'erlangga'),
    ('d0000000-0000-0000-0000-000000000007', 'SSL certificate renewal', 'SSL cert expires in 14 days. Need to schedule renewal for all subdomains.', 'open', 'high', NULL, 'admin'),
    ('d0000000-0000-0000-0000-000000000008', 'Memory leak in worker service', 'Background worker memory grows unbounded over 48h period. Requires restart.', 'in_progress', 'critical', 'a0000000-0000-0000-0000-000000000001', 'siti'),
    ('d0000000-0000-0000-0000-000000000009', 'Old API version deprecation', 'API v1 endpoints still active. Need migration plan and v1 sunset notice.', 'closed', 'low', NULL, 'admin'),
    ('d0000000-0000-0000-0000-000000000010', 'File upload size limit', 'Users cannot upload files >5MB. Need to increase limit and add progress indicator.', 'resolved', 'medium', 'a0000000-0000-0000-0000-000000000003', 'budi')
ON CONFLICT (id) DO NOTHING;
