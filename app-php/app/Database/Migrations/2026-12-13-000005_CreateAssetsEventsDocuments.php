<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

/**
 * assets + events + documents — port dari 20260609000002
 * (+ client_id/project_id dari 20260620000001).
 */
class CreateAssetsEventsDocuments extends Migration
{
    public function up(): void
    {
        $this->db->query("
            CREATE TABLE IF NOT EXISTS assets (
                id CHAR(36) NOT NULL PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                file_path VARCHAR(500) NOT NULL,
                file_size BIGINT NOT NULL DEFAULT 0,
                mime_type VARCHAR(100) NOT NULL,
                client_id CHAR(36) NULL,
                project_id CHAR(36) NULL,
                created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT fk_assets_client FOREIGN KEY (client_id)
                    REFERENCES clients (id) ON DELETE CASCADE,
                CONSTRAINT fk_assets_project FOREIGN KEY (project_id)
                    REFERENCES procurements (id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");

        $this->db->query("
            CREATE TABLE IF NOT EXISTS events (
                id CHAR(36) NOT NULL PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                description TEXT NULL,
                event_date TIMESTAMP NOT NULL,
                client_id CHAR(36) NULL,
                project_id CHAR(36) NULL,
                created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT fk_events_client FOREIGN KEY (client_id)
                    REFERENCES clients (id) ON DELETE CASCADE,
                CONSTRAINT fk_events_project FOREIGN KEY (project_id)
                    REFERENCES procurements (id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");

        $this->db->query("
            CREATE TABLE IF NOT EXISTS documents (
                id CHAR(36) NOT NULL PRIMARY KEY,
                file_id VARCHAR(255) NULL,
                file_name VARCHAR(255) NOT NULL,
                file_path VARCHAR(500) NOT NULL,
                file_url VARCHAR(500) NOT NULL,
                file_size BIGINT NOT NULL DEFAULT 0,
                file_type VARCHAR(100) NOT NULL,
                extracted_text TEXT NULL,
                client_id CHAR(36) NULL,
                project_id CHAR(36) NULL,
                created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT fk_documents_client FOREIGN KEY (client_id)
                    REFERENCES clients (id) ON DELETE CASCADE,
                CONSTRAINT fk_documents_project FOREIGN KEY (project_id)
                    REFERENCES procurements (id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
    }

    public function down(): void
    {
        foreach (['documents', 'events', 'assets'] as $t) {
            $this->db->query("DROP TABLE IF EXISTS {$t}");
        }
    }
}
