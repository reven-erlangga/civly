<?php

namespace Tests\Integration;

/**
 * ApiKeyFilter (opsi A, satu instansi): tanpa key / key salah → 401,
 * key benar → lolos, /api/health tetap publik, tanpa env key → filter mati.
 */
final class ApiKeyFilterTest extends ApiTestCase
{
    private const SECRET = 'test-api-key-secret';

    protected function setUp(): void
    {
        parent::setUp();
        putenv('CIVLY_API_KEY=' . self::SECRET);
        $_ENV['CIVLY_API_KEY']    = self::SECRET;
        $_SERVER['CIVLY_API_KEY'] = self::SECRET;
    }

    protected function tearDown(): void
    {
        putenv('CIVLY_API_KEY');
        unset($_ENV['CIVLY_API_KEY'], $_SERVER['CIVLY_API_KEY']);
        parent::tearDown();
    }

    public function testMissingKeyRejected(): void
    {
        $res = $this->withHeaders(['Content-Type' => 'application/json'])
            ->withBody(json_encode(['query' => '{ companies { id } }']))
            ->post('/graphql');
        $res->assertStatus(401);
        $this->assertStringContainsString('Unauthorized', $res->response()->getBody());
    }

    public function testWrongKeyRejected(): void
    {
        $res = $this->gql('{ companies { id } }', [], ['X-API-Key' => 'salah-total']);
        $this->assertStringContainsString('Unauthorized', json_encode($res));
    }

    public function testCorrectKeyPasses(): void
    {
        $res = $this->gql('{ companies { id } }', [], ['X-API-Key' => self::SECRET]);
        $this->assertArrayHasKey('data', $res);
        $this->assertArrayNotHasKey('errors', $res);
    }

    public function testHealthIsPublic(): void
    {
        $res = $this->withHeaders([])->get('/api/health');
        $res->assertOk();
        $this->assertStringContainsString('healthy', $res->response()->getBody());
    }

    public function testEmptyServerKeyDisablesFilter(): void
    {
        putenv('CIVLY_API_KEY=');
        $res = $this->withHeaders(['Content-Type' => 'application/json'])
            ->withBody(json_encode(['query' => '{ companies { id } }']))
            ->post('/graphql');
        $res->assertOk();
    }
}
