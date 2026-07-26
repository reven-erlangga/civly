-- Create identifier type enum
CREATE TYPE identifier_type AS ENUM ('national_identity', 'employee_identity');

-- Create procurement status and priority enums
CREATE TYPE procurement_status AS ENUM ('draft', 'active', 'completed', 'cancelled');
CREATE TYPE procurement_priority AS ENUM ('low', 'medium', 'high');

-- Create identifiers table
CREATE TABLE IF NOT EXISTS identifiers (
    id UUID PRIMARY KEY,
    censored TEXT,
    encrypted TEXT,
    type identifier_type NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create officers table
CREATE TABLE IF NOT EXISTS officers (
    id UUID PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    title VARCHAR(255),
    division VARCHAR(255),
    email_contact_id UUID REFERENCES contacts(id) ON DELETE SET NULL,
    phone_contact_id UUID REFERENCES contacts(id) ON DELETE SET NULL,
    nip_identifier_id UUID REFERENCES identifiers(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create procurements table
CREATE TABLE IF NOT EXISTS procurements (
    id UUID PRIMARY KEY,
    code VARCHAR(100) UNIQUE NOT NULL,
    service_provider VARCHAR(255),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    budget DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    deadline DATE,
    status procurement_status NOT NULL DEFAULT 'draft',
    materials JSONB NOT NULL DEFAULT '[]'::jsonb,
    upcoming_event_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    administration_document_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    milestones JSONB NOT NULL DEFAULT '[]'::jsonb,
    priority procurement_priority NOT NULL DEFAULT 'low',
    officer_id UUID REFERENCES officers(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
