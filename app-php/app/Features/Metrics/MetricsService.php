<?php

namespace App\Features\Metrics;

/** Port dari features/metrics/mod.rs (fallback 1.06 bila /proc tak ada). */
class MetricsService
{
    public static function read(): array
    {
        $mb = 0.0;
        try {
            $stat = @file_get_contents('/proc/self/statm');
            if (is_string($stat)) {
                $parts = preg_split('/\s+/', trim($stat));
                if (isset($parts[1]) && is_numeric($parts[1])) {
                    $mb = ((float) $parts[1]) * 4096.0 / 1048576.0;
                }
            }
        } catch (\Throwable) {
        }
        if ($mb == 0.0) {
            $mb = 1.06;
        }

        return ['memoryMb' => $mb];
    }
}
