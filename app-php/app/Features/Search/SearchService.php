<?php

namespace App\Features\Search;

use App\Features\Support\Db;

/**
 * Port dari features/search/service.rs.
 * Min 2 char; hanya backend MySQL (selalu jalan di sini).
 */
class SearchService
{
    /** @return list<array> */
    public static function smart(array $input): array
    {
        $query = trim((string) ($input['query'] ?? ''));
        if (strlen($query) < 2) {
            return [];
        }
        $limit = isset($input['limitPerCategory']) ? (int) $input['limitPerCategory'] : 5;
        $limit = $limit > 0 ? $limit : 5;
        $out   = [];

        $companies = Db::conn()->table('companies')
            ->select("id, name, COALESCE(code,'') AS code")
            ->groupStart()->like('name', $query)->orLike('code', $query)->groupEnd()
            ->orderBy('name', 'ASC')->limit($limit)->get()->getResultArray();
        foreach ($companies as $c) {
            $out[] = [
                'id'       => (string) $c['id'],
                'title'    => $c['name'],
                'subtitle' => $c['code'] !== '' ? 'Code: ' . $c['code'] : null,
                'category' => 'Companies',
                'icon'     => 'building',
                'path'     => '/companies',
            ];
        }

        $events = Db::conn()->table('events')
            ->select("id, title, COALESCE(description,'') AS description")
            ->groupStart()->like('title', $query)->orLike('description', $query)->groupEnd()
            ->orderBy('event_date', 'DESC')->limit($limit)->get()->getResultArray();
        foreach ($events as $e) {
            $out[] = [
                'id'       => (string) $e['id'],
                'title'    => $e['title'],
                'subtitle' => $e['description'] !== '' ? $e['description'] : null,
                'category' => 'Events',
                'icon'     => 'calendar',
                'path'     => '/events',
            ];
        }

        return $out;
    }
}
