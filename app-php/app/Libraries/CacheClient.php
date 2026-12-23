<?php

namespace App\Libraries;

/**
 * CacheClient — port dari app/src/services/redis/cache.rs.
 * Nilai disimpan sebagai JSON string. Tanpa Redis → lewat (DB sumber utama).
 */
class CacheClient
{
    public static function keyForQuery(string $entity, array $params = []): string
    {
        if ($params === []) {
            return "{$entity}:list:all";
        }
        ksort($params);
        $pairs = [];
        foreach ($params as $k => $v) {
            $pairs[] = "{$k}=" . ($v ?? '');
        }

        return $entity . ':list:' . implode(',', $pairs);
    }

    public static function keyForId(string $entity, string $id): string
    {
        return "{$entity}:id:{$id}";
    }

    public static function get(string $key): mixed
    {
        $redis = RedisConn::client();
        if ($redis === null) {
            return null;
        }
        try {
            $raw = $redis->get($key);
            if ($raw === null) {
                return null;
            }
            $decoded = json_decode((string) $raw, true);

            return $decoded ?? null;
        } catch (\Throwable) {
            return null;
        }
    }

    public static function set(string $key, mixed $value, ?int $ttlSecs = null): void
    {
        $redis = RedisConn::client();
        if ($redis === null) {
            return;
        }
        try {
            $json = json_encode($value);
            if ($ttlSecs !== null) {
                $redis->setex($key, $ttlSecs, $json);
            } else {
                $redis->set($key, $json);
            }
        } catch (\Throwable) {
        }
    }

    public static function delete(string $key): void
    {
        $redis = RedisConn::client();
        if ($redis === null) {
            return;
        }
        try {
            $redis->del([$key]);
        } catch (\Throwable) {
        }
    }

    public static function deletePattern(string $pattern): int
    {
        $redis = RedisConn::client();
        if ($redis === null) {
            return 0;
        }
        try {
            $deleted = 0;
            $cursor  = '0';
            do {
                $reply  = $redis->scan($cursor, ['MATCH' => $pattern, 'COUNT' => 100]);
                $cursor = $reply[0] ?? '0';
                $keys   = $reply[1] ?? [];
                if ($keys !== []) {
                    $deleted += (int) $redis->del($keys);
                }
            } while ($cursor !== '0' && $cursor !== 0 && $cursor !== null);

            return $deleted;
        } catch (\Throwable) {
            return 0;
        }
    }

    /** @param callable(): mixed $fetcher */
    public static function getOrSet(string $key, int $ttlSecs, callable $fetcher): mixed
    {
        $hit = self::get($key);
        if ($hit !== null) {
            return $hit;
        }
        $value = $fetcher();
        self::set($key, $value, $ttlSecs);

        return $value;
    }

    public static function invalidate(string $entity): void
    {
        self::deletePattern("{$entity}:*");
    }
}
