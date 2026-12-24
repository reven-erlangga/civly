<?php

namespace Tests\Integration;

use App\Database\Seeds\CivlySeeder;
use CodeIgniter\Test\DatabaseTestTrait;
use CodeIgniter\Test\FeatureTestTrait;

/**
 * Base integration: DB terisolasi `civly_test` (lihat phpunit.dist.xml),
 * migrate+seed ulang per test (paritas test_helpers.rs Rust).
 */
abstract class ApiTestCase extends \CodeIgniter\Test\CIUnitTestCase
{
    use DatabaseTestTrait;
    use FeatureTestTrait;

    protected $namespace   = 'App';
    protected $refresh     = true;
    protected $seed        = CivlySeeder::class;
    protected $seedOnce    = false;
    protected $basePath    = SUPPORTPATH . 'Database';
    protected $migrate     = true;
    protected $migrateOnce = false;

    public static function setUpBeforeClass(): void
    {
        parent::setUpBeforeClass();
        // SQLite3 test DB: file dibuat CI4 otomatis, tidak perlu CREATE DATABASE via mysqli.
        if ((getenv('database.tests.DBDriver') ?: '') === 'SQLite3' || ! class_exists('mysqli')) {
            return;
        }
        $host = getenv('database.default.hostname') ?: 'localhost';
        $port = (int) (getenv('database.default.port') ?: 3306);
        $user = getenv('database.default.username') ?: 'root';
        $pass = getenv('database.default.password') ?: '';
        $mysqli = new \mysqli((string) $host, (string) $user, (string) $pass, '', $port);
        if ($mysqli->connect_error === null || $mysqli->connect_error === '') {
            $mysqli->query('CREATE DATABASE IF NOT EXISTS civly_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
        }
        $mysqli->close();
    }

    protected function setUp(): void
    {
        parent::setUp();
        putenv('BACKUP_DIR=' . self::backupDir());
        $_SERVER['BACKUP_DIR'] = self::backupDir();
        $_ENV['BACKUP_DIR']    = self::backupDir();
        if (! is_dir(self::backupDir())) {
            mkdir(self::backupDir(), 0775, true);
        }
    }

    protected static function backupDir(): string
    {
        return sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'civly-backups-test';
    }

    /** @return array{data?: mixed, errors?: mixed} */
    protected function gql(string $query, array $variables = [], array $headers = []): array
    {
        $headers = array_merge(['Content-Type' => 'application/json'], $this->apiKeyHeader(), $headers);
        $res     = $this->withHeaders($headers)->withBody(json_encode([
            'query' => $query, 'variables' => $variables,
        ]))->post('/graphql');

        return self::decoded($res->response()->getBody());
    }

    /** @return array{data?: mixed, errors?: mixed} */
    public static function decoded(mixed $body): array
    {
        if (is_array($body)) {
            return $body;
        }
        $json = json_decode((string) $body, true);

        return is_array($json) ? $json : [];
    }

    protected function json(string $method, string $uri, mixed $body = null, array $headers = []): mixed
    {
        $headers = array_merge(['Content-Type' => 'application/json'], $this->apiKeyHeader(), $headers);
        $req     = $this->withHeaders($headers);
        if ($body !== null) {
            $req = $req->withBody(is_string($body) ? $body : json_encode($body));
        }
        $res = match (strtolower($method)) {
            'get'    => $req->get($uri),
            'post'   => $req->post($uri),
            'put'    => $req->put($uri),
            'patch'  => $req->patch($uri),
            'delete' => $req->delete($uri),
            default  => $req->call($method, $uri),
        };

        return new class ($res->response()) {
            public function __construct(private mixed $r)
            {
            }

            public function getJSON(bool $assoc = false): mixed
            {
                return \Tests\Integration\ApiTestCase::decoded($this->r->getBody());
            }

            public function __call(string $m, array $a): mixed
            {
                return $this->r->$m(...$a);
            }
        };
    }

    /** @return array<string,string> header X-API-Key bila env diset (filter aktif). */
    protected function apiKeyHeader(): array
    {
        $key = trim((string) (getenv('CIVLY_API_KEY') ?: ''));

        return $key === '' ? [] : ['X-API-Key' => $key];
    }

    protected function assertGqlOk(array $res, string $field): mixed
    {
        $this->assertArrayNotHasKey('errors', $res, json_encode($res['errors'] ?? null));
        $this->assertArrayHasKey('data', $res);
        $this->assertArrayHasKey($field, $res['data'] ?? []);

        return $res['data'][$field] ?? null;
    }

    protected function assertGqlError(array $res, string $needle): void
    {
        $this->assertArrayHasKey('errors', $res);
        $this->assertStringContainsString($needle, json_encode($res['errors']));
    }
}
