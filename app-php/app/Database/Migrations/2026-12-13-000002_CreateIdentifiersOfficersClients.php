<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

/**
 * identifiers + client_types + clients + officers + admin_users — port dari
 * 20260609000001_create_procurement.sql (identifiers, officers) dan
 * 20260620000001_add_client_and_project_management.sql (client_*, admin_users).
 */
class CreateIdentifiersOfficersClients extends Migration
{
    public function up(): void
    {
        $this->db->query("
            CREATE TABLE IF NOT EXISTS identifiers (
                id CHAR(36) NOT NULL PRIMARY KEY,
                censored TEXT NULL,
                encrypted TEXT NULL,
                type VARCHAR(50) NOT NULL,
                created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");

        $this->db->query("
            CREATE TABLE IF NOT EXISTS client_types (
                id CHAR(36) NOT NULL PRIMARY KEY,
                name VARCHAR(255) NOT NULL UNIQUE,
                description TEXT NULL,
                created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");

        $this->db->query("
            CREATE TABLE IF NOT EXISTS clients (
                id CHAR(36) NOT NULL PRIMARY KEY,
                name VARCHAR(255) NOT NULL UNIQUE,
                client_type_id CHAR(36) NULL,
                created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT fk_clients_type FOREIGN KEY (client_type_id)
                    REFERENCES client_types (id) ON DELETE SET NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");

        $this->db->query("
            CREATE TABLE IF NOT EXISTS officers (
                id CHAR(36) NOT NULL PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                title VARCHAR(255) NULL,
                division VARCHAR(255) NULL,
                email_contact_id CHAR(36) NULL,
                phone_contact_id CHAR(36) NULL,
                nip_identifier_id CHAR(36) NULL,
                created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT fk_officers_email FOREIGN KEY (email_contact_id)
                    REFERENCES contacts (id) ON DELETE SET NULL,
                CONSTRAINT fk_officers_phone FOREIGN KEY (phone_contact_id)
                    REFERENCES contacts (id) ON DELETE SET NULL,
                CONSTRAINT fk_officers_nip FOREIGN KEY (nip_identifier_id)
                    REFERENCES identifiers (id) ON DELETE SET NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");

        $this->db->query("
            CREATE TABLE IF NOT EXISTS admin_users (
                id CHAR(36) NOT NULL PRIMARY KEY,
                username VARCHAR(255) NOT NULL UNIQUE,
                client_id CHAR(36) NULL,
                role VARCHAR(50) NOT NULL DEFAULT 'admin',
                created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT fk_admin_users_client FOREIGN KEY (client_id)
                    REFERENCES clients (id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
    }

    public function down(): void
    {
        foreach (['admin_users', 'officers', 'clients', 'client_types', 'identifiers'] as $t) {
            $this->db->query("DROP TABLE IF EXISTS {$t}");
        }
    }
}
