<?php

namespace App\Controllers\Api;

use App\Controllers\BaseController;
use App\Features\Updater\UpdaterService;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * GET /api/update/:target/:currentVersion — port features/updater/rest.rs.
 * 200 manifest Tauri bila ada yang lebih baru, 204 bila up-to-date.
 */
class Updater extends BaseController
{
    public function check(string $target, string $currentVersion): ResponseInterface
    {
        try {
            $rel = UpdaterService::latestForPlatform($target, $currentVersion);
        } catch (\Throwable $e) {
            return $this->response->setStatusCode(500)->setBody('DB error: ' . $e->getMessage());
        }

        if ($rel === null) {
            return $this->response->setStatusCode(204)->setBody('');
        }

        return $this->response->setJSON(UpdaterService::buildPayload($rel, $target));
    }
}
