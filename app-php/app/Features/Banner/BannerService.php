<?php

namespace App\Features\Banner;

use App\Features\Support\Db;
use App\Libraries\CacheClient;
use App\Libraries\Sanitize;

/**
 * Port dari features/banner/service.rs + controller.rs + rest.rs.
 * Cache: list 30 dtk, by-id 120 dtk; mutasi → invalidate("banner").
 * activeBanners: filter jadwal + drop showOnce yang sudah dilihat.
 */
class BannerService
{
    private const LIST_TTL = 30;
    private const BY_ID_TTL = 120;

    /** @return list<array> */
    public static function list(?bool $isActive, ?string $search): array
    {
        $q = $search ?? '';
        $key = CacheClient::keyForQuery('banner', [
            'active' => $isActive === null ? 'all' : ($isActive ? 'true' : 'false'),
            'q'      => $q,
        ]);

        return CacheClient::getOrSet($key, self::LIST_TTL, static function () use ($isActive, $search) {
            $b = Db::conn()->table('banners')->where('deleted_at', null);
            if ($isActive === true) {
                $now = Db::now();
                $b->where('is_active', 1)
                    ->groupStart()->where('start_at', null)->orWhere('start_at <=', $now)->groupEnd()
                    ->groupStart()->where('end_at', null)->orWhere('end_at >=', $now)->groupEnd();
            } elseif ($isActive === false) {
                $now = Db::now();
                $b->groupStart()
                    ->where('is_active', 0)
                    ->orGroupStart()->where('start_at IS NOT NULL')->where('start_at >', $now)->groupEnd()
                    ->orGroupStart()->where('end_at IS NOT NULL')->where('end_at <', $now)->groupEnd()
                    ->groupEnd();
            }
            if ($search !== null && $search !== '') {
                $b->groupStart()->like('title', $search)->orLike('content', $search)->groupEnd();
            }
            $rows = $b->orderBy('created_at', 'DESC')->get()->getResultArray();

            return array_map([self::class, 'map'], $rows);
        });
    }

    public static function findOrFail(string $id): array
    {
        return CacheClient::getOrSet(CacheClient::keyForId('banner', $id), self::BY_ID_TTL, static function () use ($id) {
            $row = Db::conn()->table('banners')->where('id', $id)->where('deleted_at', null)->get()->getRowArray();
            if (! is_array($row)) {
                throw new \RuntimeException('Banner not found');
            }

            return self::map($row);
        });
    }

    public static function findRowOrFail(string $id): array
    {
        $row = Db::conn()->table('banners')->where('id', $id)->where('deleted_at', null)->get()->getRowArray();
        if (! is_array($row)) {
            throw new \RuntimeException('Banner not found');
        }

        return $row;
    }

    public static function create(array $input): array
    {
        $db = Db::conn();
        $id = Db::uuid();
        $now = Db::now();
        $db->table('banners')->insert([
            'id' => $id,
            'title' => Sanitize::html((string) $input['title']),
            'content' => Sanitize::html((string) $input['content']),
            'is_active' => isset($input['isActive']) ? ((bool) $input['isActive'] ? 1 : 0) : 1,
            'start_at' => Db::dt($input['startAt'] ?? null),
            'end_at' => Db::dt($input['endAt'] ?? null),
            'meta' => Db::jenc($input['meta'] ?? []),
            'deleted_at' => null, 'created_at' => $now, 'updated_at' => $now,
        ]);
        CacheClient::invalidate('banner');

        return self::map($db->table('banners')->where('id', $id)->get()->getRowArray());
    }

    public static function update(string $id, array $input): array
    {
        $db = Db::conn();
        self::findRowOrFail($id);
        $data = [];
        if (array_key_exists('title', $input) && $input['title'] !== null) {
            $data['title'] = Sanitize::html((string) $input['title']);
        }
        if (array_key_exists('content', $input) && $input['content'] !== null) {
            $data['content'] = Sanitize::html((string) $input['content']);
        }
        if (array_key_exists('isActive', $input) && $input['isActive'] !== null) {
            $data['is_active'] = $input['isActive'] ? 1 : 0;
        }
        if (array_key_exists('meta', $input) && $input['meta'] !== null) {
            $data['meta'] = Db::jenc($input['meta']);
        }
        // GraphQL memetakan startAt → Some(v): None = biarkan, bukan clear.
        if (array_key_exists('startAt', $input) && $input['startAt'] !== null) {
            $data['start_at'] = Db::dt($input['startAt']) ?? Db::now();
        }
        if (array_key_exists('endAt', $input) && $input['endAt'] !== null) {
            $data['end_at'] = Db::dt($input['endAt']) ?? Db::now();
        }
        $data['updated_at'] = Db::now();
        $db->table('banners')->where('id', $id)->update($data);
        CacheClient::invalidate('banner');

        return self::findOrFail($id);
    }

    public static function delete(string $id): bool
    {
        $db = Db::conn();
        self::findRowOrFail($id);
        $db->table('banners')->where('id', $id)->update([
            'deleted_at' => Db::now(), 'is_active' => 0, 'updated_at' => Db::now(),
        ]);
        CacheClient::invalidate('banner');

        return true;
    }

    public static function toggle(string $id, bool $isActive): array
    {
        $db = Db::conn();
        self::findRowOrFail($id);
        $db->table('banners')->where('id', $id)->update([
            'is_active' => $isActive ? 1 : 0, 'updated_at' => Db::now(),
        ]);
        CacheClient::invalidate('banner');

        return self::findOrFail($id);
    }

    /** @return list<array> */
    public static function active(?string $fingerprint): array
    {
        $fp = $fingerprint ?? '';
        $viewed = [];
        try {
            $rows = Db::conn()->table('banner_views')->select('banner_id')
                ->where('device_fingerprint', $fp)->get()->getResultArray();
            foreach ($rows as $r) {
                $viewed[$r['banner_id']] = true;
            }
        } catch (\Throwable) {
        }

        $now  = Db::now();
        $rows = Db::conn()->table('banners')->where('deleted_at', null)
            ->where('is_active', 1)
            ->groupStart()->where('start_at', null)->orWhere('start_at <=', $now)->groupEnd()
            ->groupStart()->where('end_at', null)->orWhere('end_at >=', $now)->groupEnd()
            ->orderBy('created_at', 'DESC')->get()->getResultArray();

        $out = [];
        foreach ($rows as $r) {
            $meta = Db::jdec($r['meta'] ?? null, []);
            if (($meta['showOnce'] ?? false) && isset($viewed[$r['id']])) {
                continue;
            }
            $out[] = self::map($r);
        }

        return $out;
    }

    public static function markViewed(string $bannerId, ?string $fingerprint): bool
    {
        $fp = $fingerprint ?? '';
        try {
            Db::conn()->table('banner_views')->ignore(true)->insert([
                'id' => Db::uuid(), 'banner_id' => $bannerId,
                'device_fingerprint' => $fp, 'viewed_at' => Db::now(),
            ]);

            return Db::conn()->affectedRows() > 0;
        } catch (\Throwable) {
            return false;
        }
    }

    public static function map(array $r): array
    {
        return [
            'id' => $r['id'], 'title' => $r['title'], 'content' => $r['content'],
            'isActive' => (bool) ($r['is_active'] ?? false),
            'meta' => Db::jdec($r['meta'] ?? null, []),
            'startAt' => $r['start_at'] ?? null, 'endAt' => $r['end_at'] ?? null,
            'createdAt' => $r['created_at'] ?? null, 'updatedAt' => $r['updated_at'] ?? null,
            'deletedAt' => $r['deleted_at'] ?? null,
        ];
    }
}
