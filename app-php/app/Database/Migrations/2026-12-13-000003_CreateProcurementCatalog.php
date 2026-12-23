<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

/**
 * procurement_types + procurement_forms — port dari
 * 20260620000001_add_client_and_project_management.sql.
 */
class CreateProcurementCatalog extends Migration
{
    public function up(): void
    {
        $this->db->query("
            CREATE TABLE IF NOT EXISTS procurement_types (
                id CHAR(36) NOT NULL PRIMARY KEY,
                name VARCHAR(255) NOT NULL UNIQUE,
                code_prefix VARCHAR(50) NOT NULL,
                description TEXT NULL,
                created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");

        $this->db->query("
            CREATE TABLE IF NOT EXISTS procurement_forms (
                id CHAR(36) NOT NULL PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                procurement_type_id CHAR(36) NULL,
                schema JSON NOT NULL,
                created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT fk_forms_type FOREIGN KEY (procurement_type_id)
                    REFERENCES procurement_types (id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
    }

    public function down(): void
    {
        $this->db->query('DROP TABLE IF EXISTS procurement_forms');
        $this->db->query('DROP TABLE IF EXISTS procurement_types');
    }
}
