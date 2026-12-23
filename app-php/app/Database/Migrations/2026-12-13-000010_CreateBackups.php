<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

/**
 * backups — port dari 20260609000004 + 20260802000000 (remote_url). Final shape.
 */
class CreateBackups extends Migration
{
    public function up(): void
    {
        $this->db->query("
            CREATE TABLE IF NOT EXISTS backups (
                id CHAR(36) NOT NULL PRIMARY KEY,
                filename VARCHAR(255) NOT NULL,
                file_path VARCHAR(500) NOT NULL,
                file_size BIGINT NOT NULL,
                status VARCHAR(20) NOT NULL,
                meta JSON NOT NULL,
                remote_url TEXT NULL,
                created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                restored_at TIMESTAMP NULL DEFAULT NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
    }

    public function down(): void
    {
        $this->db->query('DROP TABLE IF EXISTS backups');
    }
}
