<?php

namespace App\Features\Logs;

use App\Libraries\RedisConn;

/**
 * Port dari features/logs/mod.rs.
 * Tulis: LPUSH civly:actions "{ts} | {action}" + LTRIM 0 19.
 * Baca: LRANGE 0 -1.
 */
class LogsService
{
    public const KEY = 'civly:actions';

    public static function log(string $action): void
    {
        $redis = RedisConn::client();
        if ($redis === null) {
            return;
        }
        try {
            $msg = gmdate(DATE_RFC3339) . ' | ' . $action;
            $redis->lpush(self::KEY, [$msg]);
            $redis->ltrim(self::KEY, 0, 19);
        } catch (\Throwable) {
        }
    }

    /** @return list<string> */
    public static function read(): array
    {
        $redis = RedisConn::client();
        if ($redis === null) {
            return ['Redis connection unavailable'];
        }
        try {
            $items = $redis->lrange(self::KEY, 0, -1);

            return array_map('strval', $items ?? []);
        } catch (\Throwable) {
            return ['Failed to fetch logs from Redis'];
        }
    }
}
