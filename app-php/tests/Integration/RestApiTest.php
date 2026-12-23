<?php

namespace Tests\Integration;

final class RestApiTest extends ApiTestCase
{
    public function testRootRedirectAndHealth(): void
    {
        $res = $this->get('/');
        $this->assertSame(302, $res->response()->getStatusCode());
        $res  = $this->call('get', '/api/health');
        $json = self::decoded($res->response()->getBody());
        $this->assertSame('healthy', $json['status'] ?? null);
    }

    public function testBannerRestCrud(): void
    {
        $res     = $this->json('post', '/api/banners', ['title' => 'R1', 'content' => 'c']);
        $created = $res->getJSON(true);
        $this->assertTrue($created['success']);
        $id = $created['data']['id'];

        $list = $this->json('get', '/api/banners?is_active=true')->getJSON(true);
        $this->assertTrue($list['success']);
        $this->assertNotEmpty($list['data']);

        $upd = $this->json('put', '/api/banners/' . $id, ['title' => 'R2'])->getJSON(true);
        $this->assertSame('R2', $upd['data']['title']);

        $tog = $this->json('patch', '/api/banners/' . $id . '/toggle', ['is_active' => false])->getJSON(true);
        $this->assertFalse($tog['data']['isActive']);

        $del = $this->json('delete', '/api/banners/' . $id)->getJSON(true);
        $this->assertTrue($del['data']);
    }

    public function testUploadValidation(): void
    {
        // tanpa multipart/boundary
        $res = $this->json('post', '/api/upload', '{}');
        $this->assertSame(400, $res->getStatusCode());
    }

    public function testUpdaterManifest(): void
    {
        // tanpa release → 204
        $res = $this->json('get', '/api/update/linux-x64/9.9.9');
        $this->assertSame(204, $res->getStatusCode());

        $this->gql('mutation { createRelease(input: {version: "9.9.9", platform: "linux-x64", url: "https://x/u", signature: "sig"}) { id } }');
        $res = $this->json('get', '/api/update/linux-x64/1.0.0');
        $this->assertSame(200, $res->getStatusCode());
        $json = $res->getJSON(true);
        $this->assertSame('9.9.9', $json['version']);
        $this->assertSame('sig', $json['platforms']['linux-x64']['signature']);
    }
}
