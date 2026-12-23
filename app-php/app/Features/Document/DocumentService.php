<?php

namespace App\Features\Document;

use App\Features\Support\Db;
use App\Libraries\Sanitize;

/**
 * Port dari features/document/service.rs (tanpa mirror MongoDB — write-only,
 * tidak pernah dibaca). Ekstraksi teks PDF inline best-effort (Rust: async).
 */
class DocumentService
{
    public static function create(array $input): array
    {
        $db = Db::conn();
        $id = Db::uuid();

        $db->table('documents')->insert([
            'id'             => $id,
            'file_id'        => $input['fileId'] ?? null,
            'file_name'      => Sanitize::html((string) $input['fileName']),
            'file_path'      => Sanitize::html((string) $input['filePath']),
            'file_url'       => Sanitize::html((string) $input['fileUrl']),
            'file_size'      => (int) $input['fileSize'],
            'file_type'      => Sanitize::html((string) ($input['fileType'] ?? '')),
            'extracted_text' => null,
            'created_at'     => Db::now(),
        ]);

        $row = $db->table('documents')->where('id', $id)->get()->getRowArray();

        // Ekstraksi PDF best-effort (timeout pendek, gagal → null).
        $text = self::extractText(
            (string) ($row['file_url'] ?? ''),
            (string) ($row['file_name'] ?? ''),
            (string) ($row['file_type'] ?? '')
        );
        if ($text !== null) {
            $db->table('documents')->where('id', $id)->update(['extracted_text' => $text]);
            $row['extracted_text'] = $text;
        }

        return self::map($row);
    }

    /** @return list<array> */
    public static function byIds(array $ids): array
    {
        if ($ids === []) {
            return [];
        }
        $rows = Db::conn()->table('documents')->whereIn('id', $ids)
            ->orderBy('created_at', 'DESC')->get()->getResultArray();

        return array_map([self::class, 'map'], $rows);
    }

    private static function extractText(string $url, string $name, string $type): ?string
    {
        $isPdf = stripos($type, 'pdf') !== false
            || (bool) preg_match('/\.pdf$/i', $url)
            || (bool) preg_match('/\.pdf$/i', $name);
        if (! $isPdf || $url === '') {
            return null;
        }
        try {
            $ch = curl_init($url);
            curl_setopt_array($ch, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_TIMEOUT        => 8,
                CURLOPT_FOLLOWLOCATION => true,
            ]);
            $bytes = curl_exec($ch);
            curl_close($ch);
            if (! is_string($bytes) || $bytes === '') {
                return null;
            }

            return self::pdfToText($bytes);
        } catch (\Throwable) {
            return null;
        }
    }

    /** Ekstraktor teks PDF minimal: inflate stream FlateDecode + operator Tj/TJ. */
    public static function pdfToText(string $bytes): ?string
    {
        $texts = [];
        if (! preg_match_all('/stream[\r\n]*(.*?)[\r\n]*endstream/s', $bytes, $m)) {
            return null;
        }
        foreach ($m[1] as $stream) {
            $data = @gzinflate($stream);
            if (! is_string($data)) {
                $data = @gzuncompress($stream);
            }
            if (! is_string($data)) {
                continue;
            }
            if (preg_match_all('/\((?:\\\\.|[^\\\\()])*\)\s*Tj/', $data, $t)) {
                foreach ($t[0] as $lit) {
                    $s = substr($lit, 1, strrpos($lit, ')') - 1);
                    $s = preg_replace('/\\\\([nrtbf()\\\\])/', '$1', $s);
                    $texts[] = $s;
                }
            }
            if (preg_match_all('/\[(.*?)\]\s*TJ/s', $data, $t)) {
                foreach ($t[1] as $arr) {
                    if (preg_match_all('/\((?:\\\\.|[^\\\\()])*\)/', $arr, $parts)) {
                        foreach ($parts[0] as $lit) {
                            $texts[] = substr($lit, 1, -1);
                        }
                    }
                }
            }
        }
        $out = trim(implode("\n", $texts));

        return $out === '' ? null : $out;
    }

    public static function map(array $r): array
    {
        return [
            'id'            => $r['id'],
            'fileId'        => $r['file_id'],
            'fileName'      => $r['file_name'],
            'filePath'      => $r['file_path'],
            'fileUrl'       => $r['file_url'],
            'fileSize'      => isset($r['file_size']) ? (int) $r['file_size'] : 0,
            'fileType'      => $r['file_type'],
            'extractedText' => $r['extracted_text'] ?? null,
            'createdAt'     => $r['created_at'] ?? null,
        ];
    }
}
