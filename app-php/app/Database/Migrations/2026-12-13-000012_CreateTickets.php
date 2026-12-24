<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

/**
 * tickets + ticket_number_seq — port dari 20260609000003 + 20260620000005.
 * UUID[] + GIN Postgres → JSON biasa (tabel ini tanpa fitur, hanya seed).
 */
class CreateTickets extends Migration
{
    public function up(): void
    {
        $this->db->query("
            CREATE TABLE IF NOT EXISTS tickets (
                id CHAR(36) NOT NULL PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                description TEXT NULL,
                attachment_asset_ids JSON NOT NULL,
                status VARCHAR(20) NOT NULL DEFAULT 'open',
                priority VARCHAR(20) NOT NULL DEFAULT 'medium',
                company_id CHAR(36) NULL,
                created_by VARCHAR(255) NOT NULL DEFAULT 'system',
                ticket_number VARCHAR(50) NULL UNIQUE,
                created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT fk_tickets_company FOREIGN KEY (company_id)
                    REFERENCES companies (id) ON DELETE SET NULL
            )
        ");

        $this->db->query("
            CREATE TABLE IF NOT EXISTS ticket_number_seq (
                date_key DATE NOT NULL PRIMARY KEY,
                last_number INT NOT NULL DEFAULT 0
            )
        ");
    }

    public function down(): void
    {
        $this->db->query('DROP TABLE IF EXISTS ticket_number_seq');
        $this->db->query('DROP TABLE IF EXISTS tickets');
    }
}
