<?php

namespace App\Features\Upload;

use App\Features\Support\Db;
use App\Libraries\ImageKitClient;
use App\Libraries\UploadValidator;

/**
 * Port dari features/upload/service.rs.
 * uploadAuth = stub kosong (paritas Rust). uploadFile = base64 → ImageKit.
 * compressPdf = kompresi ulang stream + rebuild xref.
 */
class UploadService
{
    public static function auth(): array
    {
        return ['token' => '', 'expire' => 0, 'signature' => '', 'publicKey' => ''];
    }

    public static function uploadFile(array $input): array
    {
        $bytes = base64_decode((string) ($input['fileBase64'] ?? ''), true);
        if (! is_string($bytes)) {
            throw new \RuntimeException('Invalid base64');
        }
        $fileName = (string) ($input['fileName'] ?? '');
        $check    = UploadValidator::validateUpload($fileName, $bytes);
        if (! $check['allowed']) {
            throw new \RuntimeException($check['reason'] ?? 'File type not allowed');
        }

        $ik  = new ImageKitClient();
        $up  = $ik->upload($bytes, $fileName, 'assets');
        $db  = Db::conn();
        $id  = Db::uuid();
        $now = Db::now();
        $db->table('assets')->insert([
            'id' => $id, 'name' => $fileName, 'file_path' => $up['filePath'],
            'file_size' => strlen($bytes), 'mime_type' => (string) ($input['mimeType'] ?? ''),
            'client_id' => null, 'project_id' => null,
            'created_at' => $now, 'updated_at' => $now,
        ]);
        $row = $db->table('assets')->where('id', $id)->get()->getRowArray();
        if (! is_array($row)) {
            throw new \RuntimeException('Failed to map Asset row');
        }

        return [
            'id' => $row['id'], 'name' => $row['name'], 'filePath' => $row['file_path'],
            'fileSize' => (int) $row['file_size'], 'mimeType' => $row['mime_type'],
            'url' => $up['url'], 'createdAt' => $row['created_at'] ?? null,
            'updatedAt' => $row['updated_at'] ?? null,
        ];
    }

    public static function compressPdf(string $pdfBase64): string
    {
        $bytes = base64_decode($pdfBase64, true);
        if (! is_string($bytes)) {
            throw new \RuntimeException('Invalid base64');
        }
        if (substr($bytes, 0, 5) !== '%PDF-') {
            throw new \RuntimeException('PDF parse error: not a PDF');
        }

        return base64_encode(self::recompress($bytes));
    }

    /**
     * Kompresi ulang semua stream (deflate level 9) + tulis ulang xref.
     * PDF dengan object stream/XRef stream dibiarkan apa adanya.
     */
    public static function recompress(string $pdf): string
    {
        if (str_contains($pdf, '/XRef') || str_contains($pdf, '/ObjStm')) {
            return $pdf;
        }
        $objPos = []; // objNum => offset byte di output
        $pattern = '/(\d+)\s+(\d+)\s+obj\b/';
        preg_match_all($pattern, $pdf, $m, PREG_OFFSET_CAPTURE);
        $count = count($m[0]);

        // pertahankan header (%PDF-x.y + komentar biner) apa adanya
        $out = $count > 0 ? substr($pdf, 0, $m[0][0][1]) : $pdf;

        for ($i = 0; $i < $count; $i++) {
            $start = $m[0][$i][1];
            // akhir objek = posisi 'endobj' pertama setelah start
            $endObj = strpos($pdf, 'endobj', $start);
            if ($endObj === false) {
                $obj = substr($pdf, $start);
            } else {
                $obj = substr($pdf, $start, $endObj - $start + 6);
            }
            $num = (int) $m[1][$i][0];
            $gen = (int) $m[2][$i][0];

            $obj = self::recompressStreams($obj);

            $objPos[$num] = strlen($out);
            $out .= $obj . "\n";
            unset($gen);
        }

        $xrefPos = strlen($out);
        $size    = $count > 0 ? (max(array_keys($objPos)) + 1) : 1;
        $out .= "xref\n0 {$size}\n";
        for ($n = 0; $n < $size; $n++) {
            $out .= isset($objPos[$n])
                ? sprintf("%010d 00000 n \n", $objPos[$n])
                : "0000000000 00000 f \n";
        }
        // trailer: pertahankan dict penting dari trailer asli bila ada
        $trailer = "/Size {$size}";
        if (preg_match('/trailer\s*<<(.*?)>>/s', $pdf, $tm)) {
            $dict = $tm[1];
            foreach (['Root', 'Info', 'ID', 'Encrypt'] as $k) {
                if (preg_match('/\/' . $k . '\s+(\[.*?\]|<.*?>|\d+\s+\d+\s+R|\/.*?)(?=\s*\/|\s*$)/s', $dict, $km)) {
                    $trailer .= " /{$k} " . trim($km[1]);
                }
            }
        }
        if (! str_contains($trailer, '/Root')) {
            $trailer .= ' /Root 1 0 R';
        }
        $out .= "trailer\n<<{$trailer}>>\nstartxref\n{$xrefPos}\n%%EOF";

        return $out;
    }

    private static function recompressStreams(string $obj): string
    {
        return (string) preg_replace_callback(
            '/<<(?<dict>.*?)>>\s*stream\r?\n(?<data>.*?)\r?\nendstream/s',
            static function (array $mm): string {
                $dict = $mm['dict'];
                $data = $mm['data'];
                $decoded = null;
                if (str_contains($dict, '/FlateDecode')) {
                    $decoded = @gzinflate($data);
                    if (! is_string($decoded)) {
                        $decoded = @gzuncompress($data);
                    }
                }
                $raw = is_string($decoded) ? $decoded : $data;
                $comp = gzcompress($raw, 9);
                $newDict = preg_replace('/\/Filter\s*(\[.*?\]|\/\w+)/s', '', $dict);
                $newDict = trim((string) $newDict) . ' /Filter /FlateDecode';
                $newDict = (string) preg_replace('/\/Length\s+\d+/', '', $newDict);
                $newDict .= ' /Length ' . strlen($comp);

                return '<<' . $newDict . ">>\nstream\n" . $comp . "\nendstream";
            },
            $obj
        );
    }
}
