-- Extend companies with additional useful business fields.
ALTER TABLE companies ADD COLUMN IF NOT EXISTS industry VARCHAR(255);
ALTER TABLE companies ADD COLUMN IF NOT EXISTS city VARCHAR(255);
ALTER TABLE companies ADD COLUMN IF NOT EXISTS country VARCHAR(255);
ALTER TABLE companies ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active';
ALTER TABLE companies ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS logo VARCHAR(500);
ALTER TABLE companies ADD COLUMN IF NOT EXISTS tax_id VARCHAR(100);

-- Extend procurements with additional useful fields.
ALTER TABLE procurements ADD COLUMN IF NOT EXISTS start_date DATE;
ALTER TABLE procurements ADD COLUMN IF NOT EXISTS category VARCHAR(255);
ALTER TABLE procurements ADD COLUMN IF NOT EXISTS currency VARCHAR(10) DEFAULT 'IDR';
ALTER TABLE procurements ADD COLUMN IF NOT EXISTS location VARCHAR(255);
ALTER TABLE procurements ADD COLUMN IF NOT EXISTS progress INTEGER DEFAULT 0;

-- Backfill seed data for the existing sample companies.
UPDATE companies
SET industry = 'Manufaktur',
    city = 'Cikarang',
    country = 'Indonesia',
    status = 'active',
    description = 'Produsen komponen dan material konstruksi.',
    tax_id = '01.234.567.8-901.000'
WHERE code = 'CMP-A';

UPDATE companies
SET industry = 'Konstruksi',
    city = 'Bogor',
    country = 'Indonesia',
    status = 'active',
    description = 'Kontraktor penyedia material bangunan.',
    tax_id = '02.345.678.9-012.000'
WHERE code = 'CMP-B';

UPDATE companies
SET industry = 'Teknologi & Infrastruktur',
    city = 'Jakarta Selatan',
    country = 'Indonesia',
    status = 'active',
    description = 'Penyedia infrastruktur digital dan jaringan.',
    tax_id = '03.456.789.0-123.000'
WHERE code IS NULL AND name = 'PT Nusantara Infrastruktur Digital';

-- Seed a sample procurement demonstrating the new fields.
INSERT INTO procurements (
    id, code, service_provider, name, description, budget, deadline, status,
    materials, upcoming_event_ids, administration_document_ids, milestones, priority,
    start_date, category, currency, location, progress
) VALUES (
    'c0000000-0000-0000-0000-000000000001',
    'PROJ-2026-001',
    'PT Citra Mekar Perkasa',
    'Pengadaan Server Rack & Networking',
    'Pengadaan perangkat server dan jaringan untuk data center kantor pusat.',
    250000000.00,
    '2026-12-31',
    'active',
    '[]'::jsonb,
    '[]'::jsonb,
    '[]'::jsonb,
    '[]'::jsonb,
    'high',
    '2026-03-01',
    'Infrastruktur IT',
    'IDR',
    'Jakarta Pusat',
    35
) ON CONFLICT (id) DO NOTHING;

-- Seed a sample company demonstrating the new fields (in case the base seed is absent).
INSERT INTO companies (
    id, code, name, full_address, industry, city, country, status, description, tax_id, website, created_at, updated_at
) VALUES (
    'a0000000-0000-0000-0000-000000000099',
    'CMP-SEED-2026',
    'PT Mitra Konstruksi Nusantara',
    'Jl. Gatot Subroto Kav 20, Jakarta Selatan',
    'Konstruksi & Infrastruktur',
    'Jakarta Selatan',
    'Indonesia',
    'active',
    'Perusahaan kontraktor dan penyedia jasa konstruksi.',
    '02.333.444.5-667.000',
    'https://mitrakonstruksi.co.id',
    NOW(),
    NOW()
) ON CONFLICT (id) DO NOTHING;
