<?php

namespace App\Libraries;

use Predis\Client as PredisClient;

/**
 * Redis connection (predis). Best-effort: null bila REDIS_URL kosong
 * atau koneksi gagal — port dari perilaku Rust yang mengabaikan error Redis.
 */
class RedisConn
{
    private static ?PredisClient $client = null;
    private static bool $tried = false;

    public static function client(): ?PredisClient
    {
        if (self::$tried) {
            return self::$client;
        }
        self::$tried = true;

        $url = (string) (getenv('REDIS_URL') ?: '');
        if ($url === '') {
            return null;
        }

        try {
            $parts = parse_url($url);
            $params = [
                'scheme' => $parts['scheme'] ?? 'tcp',
                'host'   => $parts['host'] ?? '127.0.0.1',
                'port'   => $parts['port'] ?? 6379,
            ];
            if (isset($parts['user']) || isset($parts['pass'])) {
                $params['password'] = $parts['pass'] ?? $parts['user'] ?? null;
            }
            if (isset($parts['path']) && strlen($parts['path']) > 1) {
                $params['database'] = ltrim($parts['path'], '/');
            }
            $c = new PredisClient($params, ['timeout' => 1.0]);
            $c->ping();

            self::$client = $c;

            return $c;
        } catch (\Throwable) {
            return null;
        }
    }

    public static function reset(): void
    {
        self::$client = null;
        self::$tried  = false;
    }
}
