<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

/**
 * activities — port dari 20260609000002 (v1) + 20260726000001 (v2, final).
 * Dibuat langsung dalam bentuk final.
 */
class CreateActivities extends Migration
{
    public function up(): void
    {
        $this->db->query("
            CREATE TABLE IF NOT EXISTS activities (
                id CHAR(36) NOT NULL PRIMARY KEY,
                entity_id CHAR(36) NOT NULL,
                entity_type VARCHAR(255) NOT NULL DEFAULT '',
                action VARCHAR(50) NOT NULL DEFAULT '',
                description TEXT NOT NULL,
                procurement_id CHAR(36) NULL,
                created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                INDEX activities_entity_id_idx (entity_id),
                INDEX activities_entity_type_idx (entity_type),
                INDEX activities_procurement_id_idx (procurement_id),
                INDEX activities_created_at_idx (created_at DESC)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
    }

    public function down(): void
    {
        $this->db->query('DROP TABLE IF EXISTS activities');
    }
}
