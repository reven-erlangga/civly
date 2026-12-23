<?php

namespace App\Libraries;

/**
 * PcFingerprint — port dari app/src/middleware.rs.
 * 6 header digabung ":" dalam urutan tetap; kosong semua → null.
 * Tidak pernah gagal; tidak dipakai untuk auth/lisensi.
 */
class PcFingerprint
{
    /** @var list<string> */
    public const HEADERS = [
        'X-Machine-UUID',
        'X-Motherboard-UUID',
        'X-CPU-ID',
        'X-System-UUID',
        'X-Disk-Serial',
        'X-MAC-Address',
    ];

    public static function fromRequest(\CodeIgniter\HTTP\RequestInterface $request): ?string
    {
        $parts = [];
        foreach (self::HEADERS as $h) {
            $v = trim($request->getHeaderLine($h));
            if ($v !== '') {
                $parts[] = $v;
            }
        }

        return $parts === [] ? null : implode(':', $parts);
    }
}
