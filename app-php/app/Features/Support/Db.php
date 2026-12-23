<?php

namespace App\Features\Support;

use Ramsey\Uuid\Uuid as RamseyUuid;

/** Helper DB bersama untuk semua service. */
class Db
{
    public static function conn(): \CodeIgniter\Database\BaseConnection
    {
        return \Config\Database::connect();
    }

    public static function uuid(): string
    {
        return RamseyUuid::uuid4()->toString();
    }

    public static function now(): string
    {
        return gmdate('Y-m-d H:i:s');
    }

    /** Normalisasi input DateTime apapun (ISO8601/RFC3339) ke format MySQL UTC. */
    public static function dt(?string $v): ?string
    {
        if ($v === null || $v === '') {
            return null;
        }
        try {
            return (new \DateTimeImmutable($v))->setTimezone(new \DateTimeZone('UTC'))->format('Y-m-d H:i:s');
        } catch (\Throwable) {
            return null;
        }
    }

    public static function jenc(mixed $v): string
    {
        return json_encode($v, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) ?: '{}';
    }

    /** @return mixed */
    public static function jdec(mixed $v, mixed $fallback = []): mixed
    {
        if ($v === null || $v === '') {
            return $fallback;
        }
        if (is_array($v)) {
            return $v;
        }
        $d = json_decode((string) $v, true);

        return is_array($d) ? $d : $fallback;
    }
}
