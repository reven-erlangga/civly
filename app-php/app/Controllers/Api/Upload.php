<?php

namespace App\Controllers\Api;

use App\Controllers\BaseController;
use App\Features\Support\Db;
use App\Libraries\ApiResponse;
use App\Libraries\Idempotency;
use App\Libraries\ImageKitClient;
use App\Libraries\UploadValidator;
use CodeIgniter\HTTP\ResponseInterface;
use Ramsey\Uuid\Uuid as RamseyUuid;

/**
 * POST /api/upload — port dari features/upload/rest.rs.
 * multipart: procurement_id (teks) + file (biner). Cap 50 MB.
 */
class Upload extends BaseController
{
    public function uploadFile(): ResponseInterface
    {
        $ct = $this->request->getHeaderLine('Content-Type');
        if (stripos($ct, 'multipart/') === false || stripos($ct, 'boundary=') === false) {
            return $this->response->setStatusCode(400)->setBody('Missing boundary');
        }

        $key = Idempotency::keyFromRequest($this->request);
        if ($key !== null) {
            $cached = \App\Libraries\CacheClient::get(Idempotency::redisKey('upload', $key));
            if (is_array($cached)) {
                return $this->response->setJSON($cached);
            }
        }

        $procurementId = trim((string) $this->request->getPost('procurement_id'));
        if ($procurementId === '') {
            return $this->response->setStatusCode(400)->setBody('Missing procurement_id');
        }
        if (! RamseyUuid::isValid($procurementId)) {
            return $this->response->setStatusCode(400)->setBody('Invalid procurement_id');
        }

        $file = $this->request->getFile('file');
        if ($file === null || ! $file->isValid()) {
            return $this->response->setStatusCode(400)->setBody('Missing file');
        }
        if ($file->getSize() > 50 * 1024 * 1024) {
            return $this->response->setStatusCode(400)->setBody('File too large (max 50 MB)');
        }

        $db = Db::conn();
        $exists = $db->query(
            'SELECT EXISTS(SELECT 1 FROM procurements WHERE id = ? AND deleted_at IS NULL) AS e',
            [$procurementId]
        )->getRowArray()['e'] ?? 0;
        if (! (int) $exists) {
            return $this->response->setStatusCode(404)->setBody('Procurement not found');
        }

        $bytes = file_get_contents($file->getTempName());
        if (! is_string($bytes)) {
            return $this->response->setStatusCode(500)->setBody('Read error');
        }
        $fileName = $file->getClientName();
        $mime     = $file->getClientMimeType();
        if ($mime === 'application/octet-stream' || $mime === '') {
            $mimeMap = [
                'pdf'  => 'application/pdf',
                'png'  => 'image/png',
                'jpg'  => 'image/jpeg',
                'jpeg' => 'image/jpeg',
                'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            ];
            $ext  = strtolower(pathinfo($fileName, PATHINFO_EXTENSION));
            $mime = $mimeMap[$ext] ?? 'application/octet-stream';
        }

        $check = UploadValidator::validateUpload($fileName, $bytes);
        if (! $check['allowed']) {
            return $this->response->setStatusCode(400)->setBody($check['reason'] ?? 'Invalid file');
        }

        try {
            $up = (new ImageKitClient())->upload($bytes, $fileName, 'procurement');
        } catch (\Throwable $e) {
            return $this->response->setStatusCode(500)->setBody('ImageKit error: ' . $e->getMessage());
        }

        $assetId = Db::uuid();
        try {
            $db->table('assets')->insert([
                'id' => $assetId, 'name' => $fileName, 'file_path' => $up['filePath'],
                'file_size' => strlen($bytes), 'mime_type' => $mime,
                'client_id' => null, 'project_id' => null,
                'created_at' => Db::now(), 'updated_at' => Db::now(),
            ]);
        } catch (\Throwable $e) {
            return $this->response->setStatusCode(500)->setBody('Asset error: ' . $e->getMessage());
        }

        $docId = Db::uuid();
        try {
            $db->table('procurement_documents')->insert([
                'id' => $docId, 'procurement_id' => $procurementId,
                'identity' => $up['fileId'], 'url' => $up['url'],
                'meta' => Db::jenc(['file_name' => $fileName, 'file_size' => strlen($bytes), 'mime_type' => $mime]),
                'is_pinned' => 0, 'share_token' => null,
                'updated_at' => null, 'created_at' => Db::now(),
            ]);
        } catch (\Throwable $e) {
            return $this->response->setStatusCode(500)->setBody('Document error: ' . $e->getMessage());
        }

        $resp = [
            'id' => $docId, 'procurement_id' => $procurementId,
            'identity' => $up['fileId'], 'url' => $up['url'],
        ];
        if ($key !== null) {
            \App\Libraries\CacheClient::set(Idempotency::redisKey('upload', $key), $resp, Idempotency::TTL);
        }

        return $this->response->setJSON($resp);
    }
}
