<?php

namespace App\Controllers\Api;

use App\Controllers\BaseController;
use App\Features\Banner\BannerService;
use App\Libraries\AdminUser;
use App\Libraries\ApiResponse;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * Banner CRUD REST — port dari features/banner/rest.rs.
 * Envelope {success,data,error} HTTP 200 (paritas Rust).
 */
class Banners extends BaseController
{
    private function auth(): array
    {
        return AdminUser::resolve($this->request);
    }

    private function fail(\Throwable $e): ResponseInterface
    {
        return ApiResponse::err($e->getMessage());
    }

    public function index(): ResponseInterface
    {
        $this->auth();
        $isActive = $this->request->getGet('is_active');
        try {
            $data = BannerService::list(
                $isActive === null ? null : filter_var($isActive, FILTER_VALIDATE_BOOLEAN),
                null
            );

            return ApiResponse::ok($data);
        } catch (\Throwable $e) {
            return $this->fail($e);
        }
    }

    public function show(string $id): ResponseInterface
    {
        $this->auth();
        try {
            return ApiResponse::ok(BannerService::findOrFail($id));
        } catch (\Throwable $e) {
            return $this->fail($e);
        }
    }

    public function create(): ResponseInterface
    {
        $this->auth();
        $input = $this->request->getJSON(true) ?? [];
        try {
            return ApiResponse::ok(BannerService::create([
                'title' => $input['title'] ?? '', 'content' => $input['content'] ?? '',
                'isActive' => $input['is_active'] ?? $input['isActive'] ?? null,
                'meta' => $input['meta'] ?? null,
                'startAt' => $input['start_at'] ?? $input['startAt'] ?? null,
                'endAt' => $input['end_at'] ?? $input['endAt'] ?? null,
            ]));
        } catch (\Throwable $e) {
            return $this->fail($e);
        }
    }

    public function update(string $id): ResponseInterface
    {
        $this->auth();
        $input = $this->request->getJSON(true) ?? [];
        try {
            return ApiResponse::ok(BannerService::update($id, [
                'title' => $input['title'] ?? null, 'content' => $input['content'] ?? null,
                'isActive' => $input['is_active'] ?? $input['isActive'] ?? null,
                'meta' => $input['meta'] ?? null,
                'startAt' => $input['start_at'] ?? $input['startAt'] ?? null,
                'endAt' => $input['end_at'] ?? $input['endAt'] ?? null,
            ]));
        } catch (\Throwable $e) {
            return $this->fail($e);
        }
    }

    public function delete(string $id): ResponseInterface
    {
        $this->auth();
        try {
            return ApiResponse::ok(BannerService::delete($id));
        } catch (\Throwable $e) {
            return $this->fail($e);
        }
    }

    public function toggle(string $id): ResponseInterface
    {
        $this->auth();
        $input = $this->request->getJSON(true) ?? [];
        // Rust membaca is_active dari body JSON, default true (paritas).
        $isActive = $input['is_active'] ?? $input['isActive'] ?? true;
        try {
            return ApiResponse::ok(BannerService::toggle($id, (bool) $isActive));
        } catch (\Throwable $e) {
            return $this->fail($e);
        }
    }
}
