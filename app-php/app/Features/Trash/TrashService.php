<?php

namespace App\Features\Trash;

use App\Features\Support\Db;

/**
 * Port dari features/trash/. Hanya procurements + banners yang soft-delete.
 * restore mengembalikan deleted_at=now di payload (quirk Rust, dipertahankan).
 */
class TrashService
{
    /** @return list<array> */
    public static function items(): array
    {
        $db   = Db::conn();
        $proc = $db->table('procurements')
            ->where('deleted_at IS NOT NULL')->orderBy('deleted_at', 'DESC')->get()->getResultArray();
        $ban = $db->table('banners')
            ->where('deleted_at IS NOT NULL')->orderBy('deleted_at', 'DESC')->get()->getResultArray();

        $out = [];
        foreach ($proc as $r) {
            $out[] = [
                'id' => 'procurement:' . $r['id'], 'type' => 'procurement',
                'originalId' => $r['id'], 'name' => $r['name'], 'deletedAt' => $r['deleted_at'],
            ];
        }
        foreach ($ban as $r) {
            $out[] = [
                'id' => 'banner:' . $r['id'], 'type' => 'banner',
                'originalId' => $r['id'], 'name' => $r['title'], 'deletedAt' => $r['deleted_at'],
            ];
        }
        usort($out, static fn ($a, $b) => strcmp((string) $b['deletedAt'], (string) $a['deletedAt']));

        return array_values($out);
    }

    public static function restore(string $id): array
    {
        $pos = strpos($id, ':');
        if ($pos === false) {
            throw new \RuntimeException('Invalid trash id');
        }
        [$type, $uuid] = [substr($id, 0, $pos), substr($id, $pos + 1)];
        if (! preg_match('/^[0-9a-f-]{36}$/i', $uuid)) {
            throw new \RuntimeException('Invalid trash id');
        }
        $table = match ($type) {
            'procurement' => 'procurements',
            'banner'      => 'banners',
            default       => throw new \RuntimeException('Unsupported trash type'),
        };

        $db  = Db::conn();
        $row = $db->table($table)->where('id', $uuid)->get()->getRowArray();
        if (! is_array($row)) {
            throw new \RuntimeException('Item not found');
        }
        if ($row['deleted_at'] === null) {
            throw new \RuntimeException('Item is not in trash');
        }
        $db->table($table)->where('id', $uuid)
            ->update(['deleted_at' => null, 'updated_at' => Db::now()]);

        return [
            'id' => $id, 'type' => $type, 'originalId' => $uuid,
            'name' => $table === 'banners' ? $row['title'] : $row['name'],
            'deletedAt' => Db::now(),
        ];
    }

    public static function permanent(string $id): bool
    {
        $pos = strpos($id, ':');
        if ($pos === false) {
            throw new \RuntimeException('Invalid trash id');
        }
        [$type, $uuid] = [substr($id, 0, $pos), substr($id, $pos + 1)];
        if (! preg_match('/^[0-9a-f-]{36}$/i', $uuid)) {
            throw new \RuntimeException('Invalid trash id');
        }
        $table = match ($type) {
            'procurement' => 'procurements',
            'banner'      => 'banners',
            default       => throw new \RuntimeException('Unsupported trash type'),
        };

        $db      = Db::conn();
        $deleted = $db->table($table)->where('id', $uuid)->delete() && $db->affectedRows() > 0;
        if (! $deleted) {
            throw new \RuntimeException('Item not found');
        }

        return true;
    }
}
