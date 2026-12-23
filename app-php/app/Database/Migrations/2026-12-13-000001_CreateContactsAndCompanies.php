<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

/**
 * contacts + companies — port dari
 * app/migrations/20260609000000_create_companies.sql
 * (+ kolom tambahan dari 20260805000000 & 2x 20260809000000 digabung di sini).
 */
class CreateContactsAndCompanies extends Migration
{
    public function up(): void
    {
        $this->db->query("
            CREATE TABLE IF NOT EXISTS contacts (
                id CHAR(36) NOT NULL PRIMARY KEY,
                censored TEXT NULL,
                encrypted TEXT NULL,
                type VARCHAR(20) NOT NULL,
                created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");

        $this->db->query("
            CREATE TABLE IF NOT EXISTS companies (
                id CHAR(36) NOT NULL PRIMARY KEY,
                code VARCHAR(50) NULL UNIQUE,
                name VARCHAR(255) NOT NULL,
                full_address TEXT NULL,
                email_contact_id CHAR(36) NULL,
                phone_contact_id CHAR(36) NULL,
                fax_contact_id CHAR(36) NULL,
                website VARCHAR(255) NULL,
                industry VARCHAR(255) NULL,
                city VARCHAR(255) NULL,
                country VARCHAR(255) NULL,
                status VARCHAR(50) NULL DEFAULT 'active',
                description TEXT NULL,
                logo VARCHAR(500) NULL,
                tax_id VARCHAR(100) NULL,
                province VARCHAR(255) NULL,
                postal_code VARCHAR(20) NULL,
                legal_entity VARCHAR(50) NULL,
                founded_year INT NULL,
                employees_count INT NULL,
                created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT fk_companies_email FOREIGN KEY (email_contact_id)
                    REFERENCES contacts (id) ON DELETE SET NULL,
                CONSTRAINT fk_companies_phone FOREIGN KEY (phone_contact_id)
                    REFERENCES contacts (id) ON DELETE SET NULL,
                CONSTRAINT fk_companies_fax FOREIGN KEY (fax_contact_id)
                    REFERENCES contacts (id) ON DELETE SET NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
    }

    public function down(): void
    {
        $this->db->query('DROP TABLE IF EXISTS companies');
        $this->db->query('DROP TABLE IF EXISTS contacts');
    }
}
