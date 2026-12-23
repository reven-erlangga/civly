<?php

namespace App\Libraries;

/**
 * compare_versions — port dari updater service Rust.
 * Dotted-numeric; segmen hilang → 0; segmen non-numerik → 0.
 *
 * @return -1|0|1
 */
class VersionCompare
{
    /** @return list<int> */
    public static function parts(string $version): array
    {
        $out = [];
        foreach (explode('.', trim($version)) as $seg) {
            $seg = trim($seg);
            $out[] = is_numeric($seg) ? (int) $seg : 0;
        }

        return $out;
    }

    /** @return -1|0|1 */
    public static function compare(string $a, string $b): int
    {
        $pa  = self::parts($a);
        $pb  = self::parts($b);
        $len = max(count($pa), count($pb));
        for ($i = 0; $i < $len; $i++) {
            $x = $pa[$i] ?? 0;
            $y = $pb[$i] ?? 0;
            if ($x < $y) {
                return -1;
            }
            if ($x > $y) {
                return 1;
            }
        }

        return 0;
    }
}
