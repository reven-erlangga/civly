<?php

namespace App\Libraries;

use Ramsey\Uuid\Uuid as RamseyUuid;

/**
 * AdminUser — port dari features/procurement/auth.rs.
 * Guard tidak pernah menolak: header X-Admin-User-Id opsional,
 * fallback selalu local superadmin ("Auth removed").
 */
class AdminUser
{
    public static function resolve(\CodeIgniter\HTTP\RequestInterface $request): array
    {
        $raw = trim($request->getHeaderLine('X-Admin-User-Id'));

        if ($raw !== '' && RamseyUuid::isValid($raw)) {
            try {
                $db  = \Config\Database::connect();
                $row = $db->table('admin_users')->where('id', $raw)->get()->getRowArray();
                if (is_array($row)) {
                    return [
                        'id'       => $row['id'],
                        'username' => $row['username'],
                        'clientId' => $row['client_id'] ?? null,
                        'role'     => $row['role'],
                    ];
                }
            } catch (\Throwable) {
            }
        }

        return [
            'id'       => RamseyUuid::uuid4()->toString(),
            'username' => 'local',
            'clientId' => null,
            'role'     => 'superadmin',
        ];
    }

    public static function isSuperadmin(array $admin): bool
    {
        return ($admin['role'] ?? '') === 'superadmin' || ($admin['clientId'] ?? null) === null;
    }

    public static function hasClientAccess(array $admin, ?string $targetClientId): bool
    {
        return self::isSuperadmin($admin) || ($admin['clientId'] ?? null) === $targetClientId;
    }
}
