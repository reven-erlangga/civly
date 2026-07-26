-- Create client_types table
CREATE TABLE IF NOT EXISTS client_types (
    id UUID PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create clients table
CREATE TABLE IF NOT EXISTS clients (
    id UUID PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    client_type_id UUID REFERENCES client_types(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create admin_users table for authenticating tenants/admins
CREATE TABLE IF NOT EXISTS admin_users (
    id UUID PRIMARY KEY,
    username VARCHAR(255) NOT NULL UNIQUE,
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    role VARCHAR(50) NOT NULL DEFAULT 'admin',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create procurement_types table
CREATE TABLE IF NOT EXISTS procurement_types (
    id UUID PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    code_prefix VARCHAR(50) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create procurement_forms table for dynamic schemas
CREATE TABLE IF NOT EXISTS procurement_forms (
    id UUID PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    procurement_type_id UUID REFERENCES procurement_types(id) ON DELETE CASCADE,
    schema JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Alter procurements table to support client isolation and dynamic details
ALTER TABLE procurements ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES clients(id) ON DELETE CASCADE;
ALTER TABLE procurements ADD COLUMN IF NOT EXISTS procurement_type_id UUID REFERENCES procurement_types(id) ON DELETE SET NULL;
ALTER TABLE procurements ADD COLUMN IF NOT EXISTS procurement_form_id UUID REFERENCES procurement_forms(id) ON DELETE SET NULL;
ALTER TABLE procurements ADD COLUMN IF NOT EXISTS settings JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE procurements ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE procurements ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- Add index/unique constraint on client_id and name for procurements
CREATE UNIQUE INDEX IF NOT EXISTS procurements_client_id_name_idx ON procurements(client_id, name) WHERE deleted_at IS NULL;

-- Alter documents, events, and assets to add client_id and project_id for scoping
ALTER TABLE documents ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES clients(id) ON DELETE CASCADE;
ALTER TABLE documents ADD COLUMN IF NOT EXISTS project_id UUID REFERENCES procurements(id) ON DELETE CASCADE;

ALTER TABLE events ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES clients(id) ON DELETE CASCADE;
ALTER TABLE events ADD COLUMN IF NOT EXISTS project_id UUID REFERENCES procurements(id) ON DELETE CASCADE;

ALTER TABLE assets ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES clients(id) ON DELETE CASCADE;
ALTER TABLE assets ADD COLUMN IF NOT EXISTS project_id UUID REFERENCES procurements(id) ON DELETE CASCADE;
