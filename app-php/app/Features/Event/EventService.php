<?php

namespace App\Features\Event;

use App\Features\Activity\ActivityService;
use App\Features\Support\Db;
use App\Libraries\Idempotency;

/**
 * Port dari features/event/service.rs + mod.rs.
 * create: client-id reuse + idempotency; client_id selalu NULL (paritas).
 * update: patch, description/project tidak bisa di-clear (paritas).
 * delete: HARD (paritas).
 */
class EventService
{
    /** @return list<array> */
    public static function list(?int $month, ?int $year): array
    {
        $b = Db::conn()->table('events')
            ->select('id, title, description, event_date, project_id, created_at');
        // Portabel MySQL+SQLite3: filter rentang tanggal, bukan MONTH()/YEAR().
        if ($year !== null && $month !== null) {
            $b->where('event_date >=', sprintf('%04d-%02d-01 00:00:00', $year, $month));
            $b->where('event_date <', $month === 12
                ? sprintf('%04d-01-01 00:00:00', $year + 1)
                : sprintf('%04d-%02d-01 00:00:00', $year, $month + 1));
        } elseif ($year !== null) {
            $b->where('event_date >=', sprintf('%04d-01-01 00:00:00', $year));
            $b->where('event_date <', sprintf('%04d-01-01 00:00:00', $year + 1));
        } elseif ($month !== null) {
            $isSqlite = (Db::conn()->DBDriver ?? '') === 'SQLite3';
            $b->where($isSqlite ? "CAST(strftime('%m', event_date) AS INTEGER)" : 'MONTH(event_date)', $month);
        }
        $rows = $b->orderBy('event_date', 'ASC')->get()->getResultArray();

        return array_map([self::class, 'map'], $rows);
    }

    /** @return list<array> */
    public static function byIds(array $ids): array
    {
        if ($ids === []) {
            return [];
        }
        $rows = Db::conn()->table('events')
            ->select('id, title, description, event_date, project_id, created_at')
            ->whereIn('id', $ids)->orderBy('event_date', 'ASC')->get()->getResultArray();

        return array_map([self::class, 'map'], $rows);
    }

    public static function findOrFail(string $id): array
    {
        $row = Db::conn()->table('events')->where('id', $id)->get()->getRowArray();
        if (! is_array($row)) {
            throw new \RuntimeException('Event not found');
        }

        return self::map($row);
    }

    public static function create(array $input, ?string $idempotencyKey): array
    {
        return Idempotency::remember('event', $idempotencyKey, static function () use ($input) {
            $db = Db::conn();
            $id = $input['id'] ?? null;

            if ($id !== null && $id !== '') {
                $existing = $db->table('events')->where('id', $id)->get()->getRowArray();
                if (is_array($existing)) {
                    return self::map($existing);
                }
            } else {
                $id = Db::uuid();
            }

            $db->table('events')->insert([
                'id'          => $id,
                'title'       => $input['title'],
                'description' => $input['description'] ?? null,
                'event_date'  => Db::dt($input['eventDate']) ?? Db::now(),
                'client_id'   => null,
                'project_id'  => $input['projectId'] ?? null,
                'created_at'  => Db::now(),
            ]);

            $event = self::findOrFail($id);
            ActivityService::logCreate(['id' => $id, 'type' => 'Event'], $event['title']);

            return $event;
        });
    }

    public static function update(string $id, array $input): array
    {
        $db  = Db::conn();
        $old = $db->table('events')->where('id', $id)->get()->getRowArray();
        if (! is_array($old)) {
            throw new \RuntimeException('Event not found');
        }

        $data = [];
        if (array_key_exists('title', $input) && $input['title'] !== null) {
            $data['title'] = $input['title'];
        }
        foreach (['description', 'projectId'] as $in) {
            $col = ['description' => 'description', 'projectId' => 'project_id'][$in];
            if (array_key_exists($in, $input) && $input[$in] !== null) {
                $data[$col] = $input[$in];
            }
        }
        if (array_key_exists('eventDate', $input) && $input['eventDate'] !== null) {
            $data['event_date'] = Db::dt($input['eventDate']) ?? Db::now();
        }
        if ($data !== []) {
            $db->table('events')->where('id', $id)->update($data);
        }

        $event = self::findOrFail($id);
        ActivityService::logUpdate(['id' => $id, 'type' => 'Event'], $event['title'], '');

        return $event;
    }

    public static function delete(string $id): bool
    {
        $db      = Db::conn();
        $deleted = $db->table('events')->where('id', $id)->delete() && $db->affectedRows() > 0;
        if (! $deleted) {
            throw new \RuntimeException('Event not found');
        }
        ActivityService::logDelete(['id' => $id, 'type' => 'Event'], '');

        return true;
    }

    public static function map(array $r): array
    {
        return [
            'id'          => $r['id'],
            'title'       => $r['title'],
            'description' => $r['description'],
            'eventDate'   => $r['event_date'],
            'projectId'   => $r['project_id'] ?? null,
            'createdAt'   => $r['created_at'] ?? null,
        ];
    }
}
