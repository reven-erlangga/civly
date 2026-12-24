<?php

namespace App\Libraries;

/**
 * Header Idempotency-Key — port dari app/src/idempotency.rs.
 * Nilai verbatim tanpa validasi; absen → null (tidak pernah error).
 * Key Redis: idempotency:{entity}:{key}, TTL 86400 (24 jam), replay response.
 */
class Idempotency
{
    public const TTL = 86400;

    public static function keyFromRequest(\CodeIgniter\HTTP\RequestInterface $request): ?string
    {
        $v = $request->getHeaderLine('Idempotency-Key');

        return $v !== '' ? $v : null;
    }

    public static function redisKey(string $entity, string $key): string
    {
        return "idempotency:{$entity}:{$key}";
    }

    /**
     * @template T
     * @param callable(): T $fn
     * @return T
     */
    public static function remember(string $entity, ?string $key, callable $fn)
    {
        if ($key === null || $key === '') {
            return $fn();
        }

        $redis = RedisConn::client();
        $rkey  = self::redisKey($entity, $key);

        if ($redis !== null) {
            try {
                $hit = $redis->get($rkey);
                if ($hit !== null) {
                    $decoded = json_decode((string) $hit, true);
                    if (is_array($decoded)) {
                        return $decoded;
                    }
                }
            } catch (\Throwable) {
            }
        } else {
            try {
                $hit = \Config\Services::cache()->get(self::cacheKey($rkey));
                if (is_string($hit) && $hit !== '') {
                    $decoded = json_decode($hit, true);
                    if (is_array($decoded)) {
                        return $decoded;
                    }
                }
            } catch (\Throwable) {
            }
        }

        $result = $fn();

        if ($redis !== null) {
            try {
                $redis->setex($rkey, self::TTL, json_encode($result));
            } catch (\Throwable) {
            }
        } else {
            // Shared-hosting tanpa Redis: fallback CI4 cache (file), TTL sama.
            try {
                \Config\Services::cache()->save(self::cacheKey($rkey), json_encode($result), self::TTL);
            } catch (\Throwable) {
            }
        }

        return $result;
    }

    private static function cacheKey(string $rkey): string
    {
        return 'idem_' . sha1($rkey);
    }
}
