<?php

namespace App\Features\Updater;

use App\Features\Support\Db;
use App\Libraries\VersionCompare;

/**
 * Port dari features/updater/service.rs + rest.rs + types.rs.
 */
class UpdaterService
{
    /** @return list<array> */
    public static function releases(): array
    {
        $rows = Db::conn()->table('releases')->orderBy('created_at', 'DESC')->get()->getResultArray();

        return array_map([self::class, 'map'], $rows);
    }

    public static function createRelease(array $input): array
    {
        $db = Db::conn();
        $id = Db::uuid();
        $now = Db::now();
        $db->table('releases')->insert([
            'id' => $id, 'version' => $input['version'],
            'notes' => $input['notes'] ?? null, 'platform' => $input['platform'],
            'url' => $input['url'], 'signature' => $input['signature'],
            'is_active' => isset($input['isActive']) ? ((bool) $input['isActive'] ? 1 : 0) : 1,
            'created_at' => $now, 'updated_at' => $now,
        ]);
        $row = $db->table('releases')
            ->where('version', $input['version'])->where('platform', $input['platform'])
            ->orderBy('created_at', 'DESC')->limit(1)->get()->getRowArray();
        if (! is_array($row)) {
            throw new \RuntimeException('Release not created');
        }

        return self::map($row);
    }

    public static function deleteRelease(string $id): bool
    {
        return (bool) Db::conn()->table('releases')->where('id', $id)->delete();
    }

    /** @return ?array release terbaru yang > currentVersion */
    public static function latestForPlatform(string $platform, string $currentVersion): ?array
    {
        $rows = Db::conn()->table('releases')
            ->where('is_active', 1)->where('platform', $platform)
            ->orderBy('created_at', 'DESC')->limit(100)->get()->getResultArray();

        $best = null;
        foreach ($rows as $r) {
            if (VersionCompare::compare((string) $r['version'], $currentVersion) !== 1) {
                continue;
            }
            if ($best === null || VersionCompare::compare((string) $r['version'], (string) $best['version']) === 1) {
                $best = $r;
            }
        }

        return $best;
    }

    public static function buildPayload(array $release, string $target): array
    {
        $pub = $release['created_at'] ?? null;
        try {
            $pub = $pub ? (new \DateTimeImmutable($pub, new \DateTimeZone('UTC')))->format(DATE_RFC3339) : gmdate(DATE_RFC3339);
        } catch (\Throwable) {
            $pub = gmdate(DATE_RFC3339);
        }

        return [
            'version'   => $release['version'],
            'notes'     => $release['notes'] ?? null,
            'pub_date'  => $pub,
            'platforms' => [$target => [
                'signature' => $release['signature'],
                'url'       => $release['url'],
            ]],
        ];
    }

    public static function map(array $r): array
    {
        return [
            'id' => $r['id'], 'version' => $r['version'], 'notes' => $r['notes'] ?? null,
            'platform' => $r['platform'], 'url' => $r['url'], 'signature' => $r['signature'],
            'isActive' => (bool) ($r['is_active'] ?? false),
            'createdAt' => $r['created_at'] ?? null, 'updatedAt' => $r['updated_at'] ?? null,
        ];
    }
}
