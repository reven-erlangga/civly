<?php

namespace App\Commands;

use App\Features\Backup\BackupService;
use CodeIgniter\CLI\BaseCommand;
use CodeIgniter\CLI\CLI;

/**
 * Cron 12 jam pengganti tokio background worker Rust:
 *   0 *\/12 * * * cd /path/app-php && php spark backup:run
 */
class BackupRun extends BaseCommand
{
    protected $group       = 'Civly';
    protected $name        = 'backup:run';
    protected $description = 'Export 11 tabel ke JSON (+upload ImageKit best-effort) dan catat baris backups.';

    public function run(array $params): void
    {
        CLI::write('Starting database backup...', 'yellow');
        try {
            $backup = BackupService::trigger();
            CLI::write("Backup success: {$backup['filename']} ({$backup['fileSize']} bytes)", 'green');
        } catch (\Throwable $e) {
            CLI::error('Background backup failed: ' . $e->getMessage());
        }
    }
}
