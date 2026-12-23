<?php

namespace App\Features\Contact;

use App\Features\Support\Db;

/**
 * Kontak tersensor — port dari features/contact/service.rs + censor.rs.
 * sync(existingId, value, type): (None,isi)→insert; (Some,isi)→update;
 * (Some,kosong)→delete; (None,kosong)→null.
 */
class ContactService
{
    public static function censor(string $value, string $type): string
    {
        return strtolower($type) === 'email'
            ? self::censorEmail($value)
            : self::censorPhone($value);
    }

    public static function censorEmail(string $email): string
    {
        $at = strpos($email, '@');
        $at = $at === false ? strlen($email) : $at;
        if ($at <= 1) {
            return substr($email, 0, 1) . '***' . substr($email, min($at, strlen($email)));
        }
        if ($at <= 3) {
            $visible = substr($email, 0, min(2, $at));

            return $visible . '***' . substr($email, $at);
        }

        return substr($email, 0, 3) . '***' . substr($email, $at);
    }

    public static function censorPhone(string $phone): string
    {
        $digits = preg_replace('/\D/', '', $phone) ?? '';
        $len    = strlen($digits);
        if ($len <= 2) {
            return $digits;
        }
        if ($len <= 4) {
            return '****' . substr($digits, -2);
        }

        return '****' . substr($digits, -4);
    }

    public static function sync(?string $existingId, ?string $value, string $type): ?string
    {
        $value = $value !== null ? trim($value) : null;
        $db    = Db::conn();

        if ($existingId === null && ($value === null || $value === '')) {
            return null;
        }
        if ($existingId !== null && ($value === null || $value === '')) {
            $db->table('contacts')->where('id', $existingId)->delete();

            return null;
        }
        $censored = self::censor((string) $value, $type);
        if ($existingId !== null) {
            $db->table('contacts')->where('id', $existingId)->update([
                'censored'  => $censored,
                'encrypted' => null,
                'type'      => strtolower($type),
            ]);

            return $existingId;
        }
        $id = Db::uuid();
        $db->table('contacts')->insert([
            'id'         => $id,
            'censored'   => $censored,
            'encrypted'  => null,
            'type'       => strtolower($type),
            'created_at' => Db::now(),
        ]);

        return $id;
    }

    public static function find(?string $id): ?array
    {
        if ($id === null) {
            return null;
        }
        $row = Db::conn()->table('contacts')->where('id', $id)->get()->getRowArray();
        if (! is_array($row)) {
            return null;
        }

        return [
            'id'        => $row['id'],
            'censored'  => $row['censored'],
            'encrypted' => $row['encrypted'],
            'type'      => ucfirst((string) $row['type']),
            'createdAt' => $row['created_at'] ?? null,
        ];
    }
}
