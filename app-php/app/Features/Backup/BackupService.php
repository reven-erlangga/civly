<?php

namespace App\Features\Backup;

use App\Features\Support\Db;
use App\Libraries\ImageKitClient;

/**
 * Port dari features/backup/service.rs.
 * Export: SELECT * → JSON (pengganti to_jsonb). Restore: FK check off +
 * DELETE + re-insert dalam transaksi (pengganti TRUNCATE ... CASCADE).
 */
class BackupService
{
    public const TABLES = [
        'contacts', 'identifiers', 'companies', 'officers', 'assets',
        'events', 'documents', 'activities', 'procurements', 'banners', 'banner_views',
    ];

    /** @return list<array> */
    public static function list(): array
    {
        $rows = Db::conn()->table('backups')->orderBy('created_at', 'DESC')->get()->getResultArray();

        return array_map([self::class, 'map'], $rows);
    }

    public static function trigger(): array
    {
        $db = Db::conn();
        $id = Db::uuid();
        $ts = gmdate('Ymd_His');
        $filename = "backup_{$id}_{$ts}.json";

        $dir = (string) (getenv('BACKUP_DIR') ?: WRITEPATH . 'backups');
        if (! is_dir($dir) && ! @mkdir($dir, 0775, true)) {
            return self::failedRow('backup', $filename, '', "Failed to create backups directory: {$dir}");
        }
        $path = rtrim($dir, '/\\') . DIRECTORY_SEPARATOR . $filename;

        $dump = [];
        foreach (self::TABLES as $t) {
            try {
                $dump[$t] = $db->table($t)->get()->getResultArray();
            } catch (\Throwable) {
                $dump[$t] = [];
            }
        }
        $json = json_encode($dump, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        if (! is_string($json)) {
            return self::failedRow($id, $filename, $path, 'Failed to serialize dump');
        }
        if (@file_put_contents($path, $json) === false) {
            return self::failedRow($id, $filename, $path, 'Failed to write backup file');
        }

        $meta = [];
        $remoteUrl = null;
        $ik = new ImageKitClient();
        if ($ik->isConfigured()) {
            try {
                $up = $ik->upload($json, $filename, 'backups');
                $remoteUrl = $up['url'];
                $meta = ['fileId' => $up['fileId'], 'remote' => true];
            } catch (\Throwable $e) {
                $meta = ['remote' => false, 'uploadError' => $e->getMessage()];
            }
        }

        $now = Db::now();
        $db->table('backups')->insert([
            'id' => $id, 'filename' => $filename, 'file_path' => $path,
            'file_size' => strlen($json), 'status' => 'success',
            'meta' => Db::jenc($meta), 'remote_url' => $remoteUrl,
            'created_at' => $now, 'restored_at' => null,
        ]);

        return self::map($db->table('backups')->where('id', $id)->get()->getRowArray());
    }

    public static function restore(string $id): bool
    {
        $db  = Db::conn();
        $row = $db->table('backups')->where('id', $id)->get()->getRowArray();
        if (! is_array($row)) {
            throw new \RuntimeException('Backup not found');
        }

        $json = null;
        if (is_file((string) $row['file_path'])) {
            $json = @file_get_contents((string) $row['file_path']);
        } elseif (! empty($row['remote_url'])) {
            try {
                $json = (new ImageKitClient())->download((string) $row['remote_url']);
            } catch (\Throwable $e) {
                throw new \RuntimeException('Failed to download remote backup: ' . $e->getMessage());
            }
        }
        if (! is_string($json)) {
            throw new \RuntimeException('Backup file not found on disk');
        }
        $dump = json_decode($json, true);
        if (! is_array($dump)) {
            throw new \RuntimeException('Invalid backup file schema');
        }

        // MySQL: SET FOREIGN_KEY_CHECKS; SQLite3: PRAGMA (harus di luar transaksi!).
        $isSqlite = ($db->DBDriver ?? '') === 'SQLite3';
        $fkOff    = $isSqlite ? 'PRAGMA foreign_keys = OFF' : 'SET FOREIGN_KEY_CHECKS = 0';
        $fkOn     = $isSqlite ? 'PRAGMA foreign_keys = ON' : 'SET FOREIGN_KEY_CHECKS = 1';
        $db->query($fkOff);
        $db->transStart();
        try {
            foreach (array_reverse(self::TABLES) as $t) {
                $db->table($t)->emptyTable();
            }
            foreach (self::TABLES as $t) {
                foreach ($dump[$t] ?? [] as $record) {
                    if (is_array($record)) {
                        $db->table($t)->insert($record);
                    }
                }
            }
            $db->table('backups')->where('id', $id)->update([
                'restored_at' => Db::now(), 'status' => 'restored',
            ]);
            $db->transComplete();
            $db->query($fkOn);
        } catch (\Throwable $e) {
            $db->transComplete();
            try {
                $db->query($fkOn);
            } catch (\Throwable) {
            }
            throw new \RuntimeException('Restore failed: ' . $e->getMessage());
        }

        return $db->transStatus();
    }

    public static function delete(string $id): bool
    {
        $db  = Db::conn();
        $row = $db->table('backups')->where('id', $id)->get()->getRowArray();
        if (! is_array($row)) {
            throw new \RuntimeException('Backup not found');
        }
        $meta = Db::jdec($row['meta'] ?? null, []);
        if (! empty($meta['fileId'])) {
            try {
                (new ImageKitClient())->delete($meta['fileId']);
            } catch (\Throwable) {
            }
        }
        if (is_file((string) $row['file_path'])) {
            @unlink((string) $row['file_path']);
        }
        $db->table('backups')->where('id', $id)->delete();

        return true;
    }

    private static function failedRow(string $id, string $filename, string $path, string $message): array
    {
        $db = Db::conn();
        try {
            $db->table('backups')->insert([
                'id' => $id, 'filename' => $filename, 'file_path' => $path,
                'file_size' => 0, 'status' => 'failed',
                'meta' => Db::jenc(['error' => ['message' => $message, 'timestamp' => gmdate(DATE_RFC3339)]]),
                'remote_url' => null, 'created_at' => Db::now(), 'restored_at' => null,
            ]);
            $row = $db->table('backups')->where('id', $id)->get()->getRowArray();
            if (is_array($row)) {
                return self::map($row);
            }
        } catch (\Throwable) {
        }
        throw new \RuntimeException($message);
    }

    public static function map(array $r): array
    {
        return [
            'id' => $r['id'], 'filename' => $r['filename'], 'filePath' => $r['file_path'],
            'fileSize' => (int) ($r['file_size'] ?? 0), 'status' => ucfirst((string) ($r['status'] ?? 'failed')),
            'meta' => Db::jdec($r['meta'] ?? null, []),
            'remoteUrl' => $r['remote_url'] ?? null,
            'createdAt' => $r['created_at'] ?? null, 'restoredAt' => $r['restored_at'] ?? null,
        ];
    }
}
