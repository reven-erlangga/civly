-- Add missing business fields to companies.
-- These columns are already referenced by app/src/entity/company.rs, the
-- GraphQL types (CreateCompanyInput/UpdateCompanyInput/Company), and the
-- desktop CompanyModal form, but were never created in the database.
ALTER TABLE companies ADD COLUMN IF NOT EXISTS province VARCHAR(255);
ALTER TABLE companies ADD COLUMN IF NOT EXISTS postal_code VARCHAR(20);
ALTER TABLE companies ADD COLUMN IF NOT EXISTS legal_entity VARCHAR(50);
ALTER TABLE companies ADD COLUMN IF NOT EXISTS founded_year INTEGER;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS employees_count INTEGER;

-- Backfill the known seed company so demo data stays complete.
UPDATE companies
SET legal_entity = 'PT',
    province = 'DKI Jakarta',
    postal_code = '12790',
    founded_year = 2008,
    employees_count = 480
WHERE id = 'a0000000-0000-0000-0000-000000000099';
