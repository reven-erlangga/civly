<?php

namespace App\Libraries;

use CodeIgniter\HTTP\ResponseInterface;

/**
 * Envelope response {success, data, error} — paritas dengan
 * ApiResponse REST backend Rust (features/banner/rest.rs).
 */
class ApiResponse
{
    public static function ok(mixed $data = null, int $httpCode = 200): ResponseInterface
    {
        return response()
            ->setStatusCode($httpCode)
            ->setJSON(['success' => true, 'data' => $data]);
    }

    public static function err(string $message, int $httpCode = 200, mixed $data = null): ResponseInterface
    {
        $body = ['success' => false, 'error' => $message];
        if ($data !== null) {
            $body['data'] = $data;
        }

        return response()->setStatusCode($httpCode)->setJSON($body);
    }
}
