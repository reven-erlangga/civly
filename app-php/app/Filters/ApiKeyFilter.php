<?php

namespace App\Filters;

use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * Auth mesin-ke-mesin untuk satu instansi: header `X-API-Key` dibandingkan
 * dengan env CIVLY_API_KEY (hash_equals). Tanpa sistem login/user — desktop
 * hanya menempelkan key sekali di Preferensi.
 *
 * Dilewati bila: CIVLY_API_KEY kosong (dev lokal), /api/health (monitoring),
 * atau preflight OPTIONS (ditangani filter CORS).
 */
class ApiKeyFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $expected = trim((string) (getenv('CIVLY_API_KEY') ?: ''));
        if ($expected === '') {
            return null;
        }

        $path = trim($request->getUri()->getPath(), '/');
        if (str_ends_with($path, 'api/health') || strtoupper($request->getMethod()) === 'OPTIONS') {
            return null;
        }

        $given = trim($request->getHeaderLine('X-API-Key'));
        if (! hash_equals($expected, $given)) {
            return service('response')
                ->setStatusCode(401)
                ->setJson([
                    'errors' => [
                        ['message' => 'Unauthorized: missing or invalid API key'],
                    ],
                ]);
        }

        return null;
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        return null;
    }
}
