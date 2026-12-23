<?php

namespace App\Features\Activity;

use App\Features\Support\Db;

/**
 * Activity log — port dari features/activity/service.rs.
 * Entity yang dilog: Procurement, Officer, ProcurementDocument,
 * ProcurementMilestone, ProcurementAsset, Event.
 */
class ActivityService
{
    public static function log(array $entity, string $action, string $description): void
    {
        try {
            Db::conn()->table('activities')->insert([
                'id'             => Db::uuid(),
                'entity_id'      => $entity['id'],
                'entity_type'    => $entity['type'],
                'action'         => $action,
                'description'    => $description,
                'procurement_id' => $entity['procurementId'] ?? null,
                'created_at'     => Db::now(),
            ]);
        } catch (\Throwable) {
        }
    }

    public static function logCreate(array $entity, string $display): void
    {
        self::log($entity, 'CREATE', "{$display} created");
    }

    public static function logDelete(array $entity, string $display): void
    {
        self::log($entity, 'DELETE', "{$display} deleted");
    }

    public static function logUpdate(array $entity, string $display, string $changes): void
    {
        $c = $changes === '' ? 'no changes' : $changes;
        self::log($entity, 'UPDATE', "{$display} updated: {$c}");
    }

    /** @return list<array{field: string, from: string, to: string}> */
    public static function track(array $old, array $new, array $fields): array
    {
        $changes = [];
        foreach ($fields as $f) {
            $o = $old[$f] ?? null;
            $n = $new[$f] ?? null;
            $os = $o === null ? '—' : (string) $o;
            $ns = $n === null ? '—' : (string) $n;
            if ($os !== $ns) {
                $changes[] = "{$f}: {$os} → {$ns}";
            }
        }

        return $changes;
    }

    public static function byEntity(string $entityId, string $entityType): array
    {
        $rows = Db::conn()->table('activities')
            ->where('entity_id', $entityId)->where('entity_type', $entityType)
            ->orderBy('created_at', 'DESC')->get()->getResultArray();

        return array_map([self::class, 'map'], $rows);
    }

    public static function byProcurement(string $procurementId): array
    {
        $db  = Db::conn();
        $ids = [$procurementId];
        foreach (['procurement_documents', 'procurement_milestones', 'procurement_assets'] as $t) {
            $r = $db->table($t)->select('id')->where('procurement_id', $procurementId)->get()->getResultArray();
            foreach ($r as $row) {
                $ids[] = $row['id'];
            }
        }
        $ev = $db->table('events')->select('id')->where('project_id', $procurementId)->get()->getResultArray();
        foreach ($ev as $row) {
            $ids[] = $row['id'];
        }

        $rows = $db->table('activities')
            ->groupStart()->whereIn('entity_id', $ids)->orWhere('procurement_id', $procurementId)->groupEnd()
            ->orderBy('created_at', 'DESC')->get()->getResultArray();

        return array_map([self::class, 'map'], $rows);
    }

    public static function all(int $limit = 50, int $offset = 0): array
    {
        $rows = Db::conn()->table('activities')
            ->orderBy('created_at', 'DESC')->limit($limit, $offset)->get()->getResultArray();

        return array_map([self::class, 'map'], $rows);
    }

    public static function filtered(array $filter, int $limit = 50, int $offset = 0): array
    {
        $b = Db::conn()->table('activities');
        $action = trim((string) ($filter['action'] ?? ''));
        if ($action !== '') {
            $b->where('action', strtoupper($action));
        }
        $etype = trim((string) ($filter['entityType'] ?? ''));
        if ($etype !== '') {
            $b->where('entity_type', $etype);
        }
        if (! empty($filter['createdAfter'])) {
            $b->where('created_at >=', $filter['createdAfter']);
        }
        if (! empty($filter['createdBefore'])) {
            $b->where('created_at <=', $filter['createdBefore']);
        }
        $rows = $b->orderBy('created_at', 'DESC')->limit($limit, $offset)->get()->getResultArray();

        return array_map([self::class, 'map'], $rows);
    }

    public static function map(array $r): array
    {
        return [
            'id'            => $r['id'],
            'entityId'      => $r['entity_id'],
            'entityType'    => $r['entity_type'],
            'action'        => $r['action'],
            'description'   => $r['description'],
            'procurementId' => $r['procurement_id'] ?? null,
            'createdAt'     => $r['created_at'] ?? null,
        ];
    }
}
