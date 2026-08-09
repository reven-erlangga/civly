-- Extend companies with location & business-profile fields.
ALTER TABLE companies ADD COLUMN IF NOT EXISTS province VARCHAR(255);
ALTER TABLE companies ADD COLUMN IF NOT EXISTS postal_code VARCHAR(20);
ALTER TABLE companies ADD COLUMN IF NOT EXISTS legal_entity VARCHAR(50);
ALTER TABLE companies ADD COLUMN IF NOT EXISTS founded_year INTEGER;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS employees_count INTEGER;

-- Backfill seed data for the existing sample companies.
UPDATE companies
SET province = 'Jawa Barat',
    postal_code = '17530',
    legal_entity = 'PT',
    founded_year = 2005,
    employees_count = 450
WHERE code = 'CMP-A';

UPDATE companies
SET province = 'Jawa Barat',
    postal_code = '16915',
    legal_entity = 'CV',
    founded_year = 2010,
    employees_count = 120
WHERE code = 'CMP-B';

UPDATE companies
SET province = 'DKI Jakarta',
    postal_code = '12190',
    legal_entity = 'PT',
    founded_year = 2015,
    employees_count = 300
WHERE code IS NULL AND name = 'PT Nusantara Infrastruktur Digital';

UPDATE companies
SET province = 'DKI Jakarta',
    postal_code = '12950',
    legal_entity = 'PT',
    founded_year = 2012,
    employees_count = 250
WHERE code = 'CMP-SEED-2026';
