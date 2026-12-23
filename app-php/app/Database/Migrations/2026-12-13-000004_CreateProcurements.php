<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

/**
 * procurements — port dari 20260609000001 + 20260620000001 + 20260805000000.
 *
 * CATATAN: partial unique index Postgres
 *   UNIQUE (client_id, name) WHERE deleted_at IS NULL
 * tidak ada di MySQL — ditegakkan di service layer dalam transaksi
 * (lihat rencana sesi procurement).
 */
class CreateProcurements extends Migration
{
    public function up(): void
    {
        $this->db->query("
            CREATE TABLE IF NOT EXISTS procurements (
                id CHAR(36) NOT NULL PRIMARY KEY,
                code VARCHAR(100) NOT NULL UNIQUE,
                service_provider VARCHAR(255) NULL,
                name VARCHAR(255) NOT NULL,
                description TEXT NULL,
                budget DECIMAL(18,2) NOT NULL DEFAULT 0.00,
                deadline DATE NULL,
                status VARCHAR(20) NOT NULL DEFAULT 'draft',
                materials JSON NOT NULL,
                upcoming_event_ids JSON NOT NULL,
                administration_document_ids JSON NOT NULL,
                milestones JSON NOT NULL,
                priority VARCHAR(20) NOT NULL DEFAULT 'low',
                officer_id CHAR(36) NULL,
                client_id CHAR(36) NULL,
                procurement_type_id CHAR(36) NULL,
                procurement_form_id CHAR(36) NULL,
                settings JSON NOT NULL,
                notes TEXT NULL,
                deleted_at TIMESTAMP NULL DEFAULT NULL,
                start_date DATE NULL,
                category VARCHAR(255) NULL,
                currency VARCHAR(10) NULL DEFAULT 'IDR',
                location VARCHAR(255) NULL,
                progress INT NULL DEFAULT 0,
                created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT fk_proc_officer FOREIGN KEY (officer_id)
                    REFERENCES officers (id) ON DELETE SET NULL,
                CONSTRAINT fk_proc_client FOREIGN KEY (client_id)
                    REFERENCES clients (id) ON DELETE CASCADE,
                CONSTRAINT fk_proc_type FOREIGN KEY (procurement_type_id)
                    REFERENCES procurement_types (id) ON DELETE SET NULL,
                CONSTRAINT fk_proc_form FOREIGN KEY (procurement_form_id)
                    REFERENCES procurement_forms (id) ON DELETE SET NULL,
                INDEX idx_proc_client_name (client_id, name)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
    }

    public function down(): void
    {
        $this->db->query('DROP TABLE IF EXISTS procurements');
    }
}
