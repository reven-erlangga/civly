<?php

namespace App\Controllers\Api;

use App\Controllers\BaseController;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * GET /api/health — paritas app/src/main.rs::health().
 */
class Health extends BaseController
{
    public function index(): ResponseInterface
    {
        return $this->response->setJSON([
            'status'    => 'healthy',
            'timestamp' => date(DATE_RFC3339),
        ]);
    }
}
