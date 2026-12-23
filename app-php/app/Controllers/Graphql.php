<?php

namespace App\Controllers;

use App\Controllers\BaseController;
use App\GraphQL\CivlySchema as GraphQLSchema;
use App\Libraries\AdminUser;
use App\Libraries\Idempotency;
use App\Libraries\PcFingerprint;
use CodeIgniter\HTTP\ResponseInterface;
use GraphQL\GraphQL as GQL;

/**
 * POST /graphql — eksekutor webonyx, paritas graphql_handler Rust:
 * injeksi idempotency key + fingerprint + admin ke context tiap request.
 * GET /graphql — playground.
 */
class Graphql extends BaseController
{
    public function handle(): ResponseInterface
    {
        $body = $this->request->getJSON(true);
        if (! is_array($body)) {
            $raw  = (string) $this->request->getBody();
            $body = json_decode($raw, true) ?? [];
        }

        $context = [
            'admin'          => AdminUser::resolve($this->request),
            'idempotencyKey' => Idempotency::keyFromRequest($this->request),
            'fingerprint'    => PcFingerprint::fromRequest($this->request),
        ];

        try {
            $result = GQL::executeQuery(
                GraphQLSchema::get(),
                (string) ($body['query'] ?? ''),
                null,
                $context,
                $body['variables'] ?? null,
                $body['operationName'] ?? null
            );
            $out = $result->toArray();
        } catch (\Throwable $e) {
            $out = ['errors' => [['message' => $e->getMessage()]]];
        }

        return $this->response->setJSON($out);
    }

    public function playground(): ResponseInterface
    {
        $html = <<<'HTML'
<!DOCTYPE html><html><head><meta charset="utf-8"><title>Civly GraphQL</title>
<link rel="stylesheet" href="https://unpkg.com/graphql-playground-react/build/static/css/index.css" />
<script src="https://unpkg.com/graphql-playground-react/build/static/js/middleware.js"></script>
</head><body><div id="root"></div>
<script>window.addEventListener('load', function () {
  GraphQLPlayground.init(document.getElementById('root'), { endpoint: '/graphql', subscriptionEndpoint: '/graphql' });
})</script></body></html>
HTML;

        return $this->response->setContentType('text/html')->setBody($html);
    }
}
