<?php

namespace Tests\Unit;

use App\Features\Document\DocumentService;
use App\Features\Upload\UploadService;
use CodeIgniter\Test\CIUnitTestCase;

/** PDF: recompress valid + ekstraksi teks roundtrip. */
final class PdfTest extends CIUnitTestCase
{
    public static function minimalPdf(string $text): string
    {
        $stream = "BT /F1 12 Tf 72 720 Td ({$text}) Tj ET";

        return "%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n"
            . "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n"
            . "3 0 obj\n<< /Type /Page /Parent 2 0 R /Contents 4 0 R >>\nendobj\n"
            . "4 0 obj\n<< /Length " . strlen($stream) . " >>\nstream\n{$stream}\nendstream\nendobj\n"
            . "trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n0\n%%EOF";
    }

    public function testRecompressRoundtrip(): void
    {
        $pdf = self::minimalPdf('HelloCivly');
        $out = UploadService::recompress($pdf);
        $this->assertStringStartsWith('%PDF-', $out);
        $this->assertStringEndsWith('%%EOF', $out);
        $this->assertStringContainsString('HelloCivly', (string) DocumentService::pdfToText($out));
    }

    public function testNonPdfRejected(): void
    {
        $this->expectException(\RuntimeException::class);
        UploadService::compressPdf(base64_encode('bukan pdf'));
    }
}
