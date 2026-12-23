<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

/**
 * procurement_documents + procurement_milestones + procurement_assets —
 * port dari 20260620000006 (v1) + 20260705000000 (reshape documents)
 * + 20260726000002 (is_pinned, share_token, updated_at). Final shape.
 */
class CreateProcurementSubTables extends Migration
{
    public function up(): void
    {
        $this->db->query("
            CREATE TABLE IF NOT EXISTS procurement_documents (
                id CHAR(36) NOT NULL PRIMARY KEY,
                procurement_id CHAR(36) NOT NULL,
                identity VARCHAR(255) NULL,
                url TEXT NULL,
                meta JSON NOT NULL,
                is_pinned TINYINT(1) NOT NULL DEFAULT 0,
                share_token VARCHAR(64) NULL,
                updated_at TIMESTAMP NULL DEFAULT NULL,
                created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_procurement_documents_procurement (procurement_id),
                INDEX idx_procurement_documents_pinned (procurement_id, is_pinned),
                INDEX idx_procurement_documents_share (share_token),
                CONSTRAINT fk_pdoc_proc FOREIGN KEY (procurement_id)
                    REFERENCES procurements (id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");

        $this->db->query("
            CREATE TABLE IF NOT EXISTS procurement_milestones (
                id CHAR(36) NOT NULL PRIMARY KEY,
                procurement_id CHAR(36) NOT NULL,
                name VARCHAR(255) NOT NULL,
                description TEXT NULL,
                target_date DATE NULL,
                actual_date DATE NULL,
                progress INT NULL DEFAULT 0,
                status VARCHAR(50) NULL DEFAULT 'pending',
                created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_procurement_milestones_procurement (procurement_id),
                CONSTRAINT fk_pms_proc FOREIGN KEY (procurement_id)
                    REFERENCES procurements (id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");

        $this->db->query("
            CREATE TABLE IF NOT EXISTS procurement_assets (
                id CHAR(36) NOT NULL PRIMARY KEY,
                procurement_id CHAR(36) NOT NULL,
                asset_name VARCHAR(255) NOT NULL,
                specification TEXT NULL,
                quantity INT NULL DEFAULT 1,
                unit VARCHAR(50) NULL,
                created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_procurement_assets_procurement (procurement_id),
                CONSTRAINT fk_pa_proc FOREIGN KEY (procurement_id)
                    REFERENCES procurements (id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
    }

    public function down(): void
    {
        foreach (['procurement_assets', 'procurement_milestones', 'procurement_documents'] as $t) {
            $this->db->query("DROP TABLE IF EXISTS {$t}");
        }
    }
}
