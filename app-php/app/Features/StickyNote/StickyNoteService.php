<?php

namespace App\Features\StickyNote;

use App\Features\Support\Db;
use App\Libraries\Idempotency;

/**
 * Port dari features/sticky_note/service.rs.
 * Fingerprint wajib di semua 6 operasi (dispatcher melempar bila kosong).
 */
class StickyNoteService
{
    /** @return list<array> */
    public static function listAll(string $fp): array
    {
        $rows = Db::conn()->table('sticky_notes')
            ->where('pc_fingerprint', $fp)->orderBy('created_at', 'DESC')->get()->getResultArray();

        return array_map([self::class, 'map'], $rows);
    }

    /** @return list<array> */
    public static function list(string $fp, int $limit): array
    {
        $rows = Db::conn()->table('sticky_notes')
            ->where('pc_fingerprint', $fp)->orderBy('created_at', 'DESC')
            ->limit($limit)->get()->getResultArray();

        return array_map([self::class, 'map'], $rows);
    }

    public static function create(array $input, string $fp, ?string $idempotencyKey): array
    {
        return Idempotency::remember('sticky_note', $idempotencyKey, static function () use ($input, $fp) {
            $db = Db::conn();
            $id = $input['id'] ?? null;

            if ($id !== null && $id !== '') {
                $existing = $db->table('sticky_notes')->where('id', $id)->get()->getRowArray();
                if (is_array($existing)) {
                    return self::map($existing);
                }
            } else {
                $id = Db::uuid();
            }

            $now = Db::now();
            $db->table('sticky_notes')->insert([
                'id' => $id, 'pc_fingerprint' => $fp,
                'title' => $input['title'], 'content' => $input['content'],
                'color' => $input['color'] ?? null,
                'created_at' => $now, 'updated_at' => $now,
            ]);

            return self::map($db->table('sticky_notes')->where('id', $id)->get()->getRowArray());
        });
    }

    public static function update(array $input, string $fp): array
    {
        $db  = Db::conn();
        $old = $db->table('sticky_notes')->where('id', $input['id'])->get()->getRowArray();
        if (! is_array($old)) {
            throw new \RuntimeException('Sticky note not found.');
        }
        if ($old['pc_fingerprint'] !== $fp) {
            throw new \RuntimeException('Sticky note does not belong to this PC.');
        }

        $data = ['updated_at' => Db::now()];
        if (array_key_exists('title', $input) && $input['title'] !== null) {
            $data['title'] = $input['title'];
        }
        if (array_key_exists('content', $input) && $input['content'] !== null) {
            $data['content'] = $input['content'];
        }
        // color .or(): null = biarkan (tidak bisa clear) — paritas Rust.
        if (array_key_exists('color', $input) && $input['color'] !== null) {
            $data['color'] = $input['color'];
        }
        $db->table('sticky_notes')->where('id', $input['id'])->update($data);

        return self::map($db->table('sticky_notes')->where('id', $input['id'])->get()->getRowArray());
    }

    public static function delete(string $id, string $fp): bool
    {
        $db  = Db::conn();
        $old = $db->table('sticky_notes')->where('id', $id)->get()->getRowArray();
        if (! is_array($old)) {
            throw new \RuntimeException('Sticky note not found.');
        }
        if ($old['pc_fingerprint'] !== $fp) {
            throw new \RuntimeException('Sticky note does not belong to this PC.');
        }
        $db->table('sticky_notes')->where('id', $id)->delete();

        return true;
    }

    public static function deleteAll(string $fp): bool
    {
        Db::conn()->table('sticky_notes')->where('pc_fingerprint', $fp)->delete();

        return true;
    }

    public static function map(array $r): array
    {
        return [
            'id' => $r['id'], 'pcFingerprint' => $r['pc_fingerprint'],
            'title' => $r['title'], 'content' => $r['content'],
            'color' => $r['color'] ?? null,
            'createdAt' => $r['created_at'], 'updatedAt' => $r['updated_at'],
        ];
    }
}
