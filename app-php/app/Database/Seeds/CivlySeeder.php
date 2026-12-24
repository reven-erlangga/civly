<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

/**
 * Seed + backfill demo — port dari ON CONFLICT DO NOTHING & UPDATE
 * di app/migrations/*.sql. Aman dijalankan ulang (idempotent).
 */
class CivlySeeder extends Seeder
{
    public function run(): void
    {
        $db = $this->db;
        // MySQL: INSERT IGNORE; SQLite3: INSERT OR IGNORE (+ CURRENT_TIMESTAMP, bukan NOW()).
        $isSqlite = ($db->DBDriver ?? '') === 'SQLite3';
        $ignore   = $isSqlite ? 'INSERT OR IGNORE' : 'INSERT IGNORE';
        $now      = $isSqlite ? 'CURRENT_TIMESTAMP' : 'NOW()';

        // ── contacts (8) ──────────────────────────────────────────────
        $contacts = [
            ['b0000000-0000-0000-0000-000000000001', 'i***@citramekar.co.id', null, 'email'],
            ['b0000000-0000-0000-0000-000000000002', '6281****5678', null, 'phone'],
            ['b0000000-0000-0000-0000-000000000003', '6281****5600', null, 'fax'],
            ['b0000000-0000-0000-0000-000000000005', 'a***@sumbarmakmur.id', null, 'email'],
            ['b0000000-0000-0000-0000-000000000006', '6281****8776', null, 'phone'],
            ['b0000000-0000-0000-0000-000000000007', '6281****8700', null, 'fax'],
            ['b0000000-0000-0000-0000-000000000008', 'c***@nusantara-digital.id', null, 'email'],
            ['b0000000-0000-0000-0000-000000000009', '6281****4332', null, 'phone'],
        ];
        foreach ($contacts as [$id, $censored, $encrypted, $type]) {
            $db->query(
                $ignore . ' INTO contacts (id, censored, encrypted, type) VALUES (?, ?, ?, ?)',
                [$id, $censored, $encrypted, $type]
            );
        }

        // ── companies (3 + 1 seed) ────────────────────────────────────
        $db->query(
            "{$ignore} INTO companies (id, code, name, full_address, email_contact_id, phone_contact_id, fax_contact_id, website) VALUES
            ('a0000000-0000-0000-0000-000000000001', 'CMP-A', 'PT Citra Mekar Perkasa', 'Jl. Industri No. 45, Kawasan Industri Modernland, Cikarang, Bekasi, Jawa Barat 17530', 'b0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000003', 'https://citramekar.co.id'),
            ('a0000000-0000-0000-0000-000000000002', 'CMP-B', 'CV Sumber Makmur Jaya', 'Jl. Raya Narogong Km 18, Cibinong, Bogor, Jawa Barat 16915', 'b0000000-0000-0000-0000-000000000005', 'b0000000-0000-0000-0000-000000000006', 'b0000000-0000-0000-0000-000000000007', NULL),
            ('a0000000-0000-0000-0000-000000000003', NULL, 'PT Nusantara Infrastruktur Digital', 'Menara Lt. 12, Jl. Jend. Sudirman Kav 52-53, Jakarta Selatan 12190', 'b0000000-0000-0000-0000-000000000008', 'b0000000-0000-0000-0000-000000000009', NULL, 'https://nusantara-digital.id')"
        );
        $db->query(
            "{$ignore} INTO companies (id, code, name, full_address, industry, city, country, status, description, tax_id, website, created_at, updated_at) VALUES
            ('a0000000-0000-0000-0000-000000000099', 'CMP-SEED-2026', 'PT Mitra Konstruksi Nusantara', 'Jl. Gatot Subroto Kav 20, Jakarta Selatan', 'Konstruksi & Infrastruktur', 'Jakarta Selatan', 'Indonesia', 'active', 'Perusahaan kontraktor dan penyedia jasa konstruksi.', '02.333.444.5-667.000', 'https://mitrakonstruksi.co.id', {$now}, {$now})"
        );

        // ── backfill companies (20260805000000) ───────────────────────
        $db->query("UPDATE companies SET industry='Manufaktur', city='Cikarang', country='Indonesia', status='active', description='Produsen komponen dan material konstruksi.', tax_id='01.234.567.8-901.000' WHERE code='CMP-A'");
        $db->query("UPDATE companies SET industry='Konstruksi', city='Bogor', country='Indonesia', status='active', description='Kontraktor penyedia material bangunan.', tax_id='02.345.678.9-012.000' WHERE code='CMP-B'");
        $db->query("UPDATE companies SET industry='Teknologi & Infrastruktur', city='Jakarta Selatan', country='Indonesia', status='active', description='Penyedia infrastruktur digital dan jaringan.', tax_id='03.456.789.0-123.000' WHERE code IS NULL AND name='PT Nusantara Infrastruktur Digital'");

        // ── backfill companies (2x 20260809000000) ────────────────────
        $db->query("UPDATE companies SET legal_entity='PT', province='DKI Jakarta', postal_code='12790', founded_year=2008, employees_count=480 WHERE id='a0000000-0000-0000-0000-000000000099'");
        $db->query("UPDATE companies SET province='Jawa Barat', postal_code='17530', legal_entity='PT', founded_year=2005, employees_count=450 WHERE code='CMP-A'");
        $db->query("UPDATE companies SET province='Jawa Barat', postal_code='16915', legal_entity='CV', founded_year=2010, employees_count=120 WHERE code='CMP-B'");
        $db->query("UPDATE companies SET province='DKI Jakarta', postal_code='12190', legal_entity='PT', founded_year=2015, employees_count=300 WHERE code IS NULL AND name='PT Nusantara Infrastruktur Digital'");
        $db->query("UPDATE companies SET province='DKI Jakarta', postal_code='12950', legal_entity='PT', founded_year=2012, employees_count=250 WHERE code='CMP-SEED-2026'");

        // ── procurement seed (20260805000000) ─────────────────────────
        $db->query(
            "{$ignore} INTO procurements (id, code, service_provider, name, description, budget, deadline, status, materials, upcoming_event_ids, administration_document_ids, milestones, priority, start_date, category, currency, location, progress, settings) VALUES
            ('c0000000-0000-0000-0000-000000000001', 'PROJ-2026-001', 'PT Citra Mekar Perkasa', 'Pengadaan Server Rack & Networking', 'Pengadaan perangkat server dan jaringan untuk data center kantor pusat.', 250000000.00, '2026-12-31', 'active', '[]', '[]', '[]', '[]', 'high', '2026-03-01', 'Infrastruktur IT', 'IDR', 'Jakarta Pusat', 35, '{}')"
        );

        // ── tickets (10) ──────────────────────────────────────────────
        $tickets = [
            ['d0000000-0000-0000-0000-000000000001', 'Server downtime on production', 'Production server unresponsive since 08:00 AM. All services affected. Need immediate investigation.', 'open', 'critical', 'a0000000-0000-0000-0000-000000000001', 'erlangga'],
            ['d0000000-0000-0000-0000-000000000002', 'Email delivery failure', 'Outgoing emails from the CRM module are not being delivered to external recipients.', 'in_progress', 'high', 'a0000000-0000-0000-0000-000000000001', 'siti'],
            ['d0000000-0000-0000-0000-000000000003', 'Invoice PDF generation error', 'PDF export of invoices produces corrupted files. Screenshot attached.', 'open', 'medium', 'a0000000-0000-0000-0000-000000000002', 'budi'],
            ['d0000000-0000-0000-0000-000000000004', 'Dashboard loading slow', 'Main dashboard takes >10 seconds to load. Suspect unoptimized queries.', 'in_progress', 'medium', null, 'admin'],
            ['d0000000-0000-0000-0000-000000000005', 'User registration form validation', 'Phone field accepts non-numeric characters. Needs proper client-side validation.', 'resolved', 'low', 'a0000000-0000-0000-0000-000000000003', 'rudi'],
            ['d0000000-0000-0000-0000-000000000006', 'Data export timeout', 'Exporting >10000 records causes request timeout. Need pagination or async export.', 'open', 'high', 'a0000000-0000-0000-0000-000000000002', 'erlangga'],
            ['d0000000-0000-0000-0000-000000000007', 'SSL certificate renewal', 'SSL cert expires in 14 days. Need to schedule renewal for all subdomains.', 'open', 'high', null, 'admin'],
            ['d0000000-0000-0000-0000-000000000008', 'Memory leak in worker service', 'Background worker memory grows unbounded over 48h period. Requires restart.', 'in_progress', 'critical', 'a0000000-0000-0000-0000-000000000001', 'siti'],
            ['d0000000-0000-0000-0000-000000000009', 'Old API version deprecation', 'API v1 endpoints still active. Need migration plan and v1 sunset notice.', 'closed', 'low', null, 'admin'],
            ['d0000000-0000-0000-0000-000000000010', 'File upload size limit', 'Users cannot upload files >5MB. Need to increase limit and add progress indicator.', 'resolved', 'medium', 'a0000000-0000-0000-0000-000000000003', 'budi'],
        ];
        foreach ($tickets as [$id, $title, $desc, $status, $priority, $companyId, $by]) {
            $db->query(
                $ignore . ' INTO tickets (id, title, description, attachment_asset_ids, status, priority, company_id, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                [$id, $title, $desc, '[]', $status, $priority, $companyId, $by]
            );
        }

        // ── ticket_number backfill (20260620000005, versi MySQL) ──────
        $rows = $db->query(
            "SELECT id, DATE(created_at) AS d FROM tickets WHERE ticket_number IS NULL AND created_at IS NOT NULL ORDER BY created_at"
        )->getResultArray();
        $counters = [];
        foreach ($rows as $row) {
            $dateKey      = str_replace('-', '', (string) $row['d']);
            $counters[$row['d']] = ($counters[$row['d']] ?? 0) + 1;
            $number = sprintf('TKT-%s-%04d', $dateKey, $counters[$row['d']]);
            $db->query('UPDATE tickets SET ticket_number = ? WHERE id = ?', [$number, $row['id']]);
        }
        $seq = $db->query(
            'SELECT DATE(created_at) AS d, COUNT(*) AS c FROM tickets WHERE created_at IS NOT NULL GROUP BY DATE(created_at)'
        )->getResultArray();
        foreach ($seq as $row) {
            $db->query(
                $isSqlite
                    ? 'INSERT INTO ticket_number_seq (date_key, last_number) VALUES (?, ?) ON CONFLICT(date_key) DO UPDATE SET last_number = MAX(ticket_number_seq.last_number, excluded.last_number)'
                    : 'INSERT INTO ticket_number_seq (date_key, last_number) VALUES (?, ?) ON DUPLICATE KEY UPDATE last_number = GREATEST(last_number, VALUES(last_number))',
                [$row['d'], $row['c']]
            );
        }
    }
}
