<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

/**
 * sticky_notes — port dari 20260621000000_create_sticky_notes.sql.
 */
class CreateStickyNotes extends Migration
{
    public function up(): void
    {
        $this->db->query("
            CREATE TABLE IF NOT EXISTS sticky_notes (
                id CHAR(36) NOT NULL PRIMARY KEY,
                pc_fingerprint VARCHAR(512) NOT NULL,
                title VARCHAR(255) NOT NULL,
                content TEXT NOT NULL,
                color VARCHAR(50) NULL,
                created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                INDEX sticky_notes_fp_idx (pc_fingerprint)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
    }

    public function down(): void
    {
        $this->db->query('DROP TABLE IF EXISTS sticky_notes');
    }
}
