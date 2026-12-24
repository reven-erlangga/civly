<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

/**
 * banners + banner_views — port dari 20260609000006 + 20260620000000
 * (deleted_at) + 20260620000004 (meta + banner_views). Final shape.
 */
class CreateBanners extends Migration
{
    public function up(): void
    {
        $this->db->query("
            CREATE TABLE IF NOT EXISTS banners (
                id CHAR(36) NOT NULL PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                content TEXT NOT NULL,
                is_active TINYINT(1) NOT NULL DEFAULT 1,
                start_at TIMESTAMP NULL DEFAULT NULL,
                end_at TIMESTAMP NULL DEFAULT NULL,
                meta JSON NOT NULL,
                deleted_at TIMESTAMP NULL DEFAULT NULL,
                created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
            )
        ");

        $this->db->query("
            CREATE TABLE IF NOT EXISTS banner_views (
                id CHAR(36) NOT NULL PRIMARY KEY,
                banner_id CHAR(36) NOT NULL,
                device_fingerprint VARCHAR(255) NOT NULL,
                viewed_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                UNIQUE (banner_id, device_fingerprint),
                CONSTRAINT fk_banner_views_banner FOREIGN KEY (banner_id)
                    REFERENCES banners (id) ON DELETE CASCADE
            )
        ");
    }

    public function down(): void
    {
        $this->db->query('DROP TABLE IF EXISTS banner_views');
        $this->db->query('DROP TABLE IF EXISTS banners');
    }
}
