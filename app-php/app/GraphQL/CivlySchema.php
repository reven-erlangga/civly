<?php

namespace App\GraphQL;

use App\GraphQL\Resolvers\Dispatcher;
use GraphQL\GraphQL as GQL;
use GraphQL\Type\Definition\Type;
use GraphQL\Type\Schema as GQLSchema;
use GraphQL\Utils\AST;
use GraphQL\Utils\BuildSchema;

/**
 * Skema GraphQL — paritas async-graphql Rust.
 * SDL di schema.graphqls + dispatcher terpusat; service mengembalikan
 * array camelCase sehingga default resolver cukup untuk field skalar.
 */
class CivlySchema
{
    private static ?GQLSchema $schema = null;

    public static function get(): GQLSchema
    {
        if (self::$schema === null) {
            $sdl    = file_get_contents(__DIR__ . '/schema.graphqls');
            $schema = BuildSchema::build($sdl, function (array $typeConfig) {
                return match ($typeConfig['name'] ?? '') {
                    'UUID' => $typeConfig + [
                        'serialize'    => static fn ($v) => (string) $v,
                        'parseValue'   => static fn ($v) => (string) $v,
                        'parseLiteral' => static fn ($node) => $node->value ?? null,
                    ],
                    'DateTime' => $typeConfig + [
                        'serialize'    => static fn ($v) => Schema::serializeDateTime($v),
                        'parseValue'   => static fn ($v) => (string) $v,
                        'parseLiteral' => static fn ($node) => $node->value ?? null,
                    ],
                    'NaiveDate' => $typeConfig + [
                        'serialize'    => static fn ($v) => substr((string) $v, 0, 10),
                        'parseValue'   => static fn ($v) => substr((string) $v, 0, 10),
                        'parseLiteral' => static fn ($node) => isset($node->value) ? substr((string) $node->value, 0, 10) : null,
                    ],
                    'JSON' => $typeConfig + [
                        'serialize'    => static fn ($v) => is_string($v) ? (json_decode($v, true) ?? $v) : $v,
                        'parseValue'   => static fn ($v) => $v,
                        'parseLiteral' => static fn ($node) => AST::valueFromASTUntyped($node),
                    ],
                    default => $typeConfig,
                };
            });
            self::attachResolvers($schema);
            self::$schema = $schema;
        }

        return self::$schema;
    }

    public static function reset(): void
    {
        self::$schema = null;
    }

    private static function attachResolvers(GQLSchema $schema): void
    {
        $query = $schema->getQueryType();
        foreach ($query->getFields() as $name => $field) {
            $field->resolveFn = static fn ($root, array $args, $ctx) => Dispatcher::query($name, $args, $ctx);
        }
        $mutation = $schema->getMutationType();
        foreach ($mutation->getFields() as $name => $field) {
            $field->resolveFn = static fn ($root, array $args, $ctx) => Dispatcher::mutation($name, $args, $ctx);
        }
        $subscription = $schema->getSubscriptionType();
        foreach ($subscription->getFields() as $name => $field) {
            $field->resolveFn   = static fn ($root, array $args, $ctx) => Dispatcher::subscription($name, $args, $ctx);
            $field->subscribeFn = static fn ($root, array $args, $ctx) => Dispatcher::subscribe($name, $args, $ctx);
        }

        // Relasi lazy (DB lookup) — port dari ComplexObject Rust.
        $map = $schema->getTypeMap();
        $rel = [
            'Procurement' => ['officer' => 'procurementOfficer', 'client' => 'procurementClient'],
            'Company'     => ['email' => 'companyContact', 'phone' => 'companyContact', 'fax' => 'companyContact'],
            'Officer'     => ['email' => 'officerContact', 'phone' => 'officerContact'],
        ];
        foreach ($rel as $type => $fields) {
            if (! isset($map[$type])) {
                continue;
            }
            foreach ($fields as $fname => $handler) {
                $f = $map[$type]->getField($fname);
                $f->resolveFn = static fn ($root, array $args, $ctx) => Dispatcher::relation($handler, $fname, $root, $ctx);
            }
        }
        // Field turunan meta JSON (port ComplexObject ProcurementDocument).
        if (isset($map['ProcurementDocument'])) {
            foreach (['documentName' => 'metaFileName', 'fileSize' => 'metaFileSize', 'mimeType' => 'metaMimeType'] as $fname => $handler) {
                $f = $map['ProcurementDocument']->getField($fname);
                $f->resolveFn = static fn ($root, array $args, $ctx) => Dispatcher::relation($handler, $fname, $root, $ctx);
            }
        }
    }

    public static function serializeDateTime(mixed $v): ?string
    {
        if ($v === null || $v === '') {
            return null;
        }
        $s = (string) $v;
        try {
            $dt = new \DateTimeImmutable($s, new \DateTimeZone('UTC'));

            return $dt->format(DATE_RFC3339);
        } catch (\Throwable) {
            return $s;
        }
    }
}
