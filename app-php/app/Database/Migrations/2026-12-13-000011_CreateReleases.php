<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

/**
 * releases — port dari 20260802000001_create_releases.sql.
 */
class CreateReleases extends Migration
{
    public function up(): void
    {
        $this->db->query("
            CREATE TABLE IF NOT EXISTS releases (
                id CHAR(36) NOT NULL PRIMARY KEY,
                version VARCHAR(50) NOT NULL,
                notes TEXT NULL,
                platform VARCHAR(100) NOT NULL,
                url VARCHAR(500) NOT NULL,
                signature TEXT NOT NULL,
                is_active TINYINT(1) NOT NULL DEFAULT 1,
                created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                INDEX releases_platform_version_idx (platform, version)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
    }

    public function down(): void
    {
        $this->db->query('DROP TABLE IF EXISTS releases');
    }
}
