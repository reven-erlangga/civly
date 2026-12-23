<?php

namespace Tests\Unit;

use App\Libraries\UploadValidator;
use CodeIgniter\Test\CIUnitTestCase;

/** Port dari upload_validator (Rust) — whitelist + magic bytes. */
final class ValidatorTest extends CIUnitTestCase
{
    public function testAllowedTypes(): void
    {
        $this->assertTrue(UploadValidator::validateUpload('a.pdf', "%PDF-1.4 hello")['allowed']);
        $this->assertTrue(UploadValidator::validateUpload('a.png', "\x89PNG\x0d\x0a\x1a\x0a" . 'xx')['allowed']);
        $this->assertTrue(UploadValidator::validateUpload('a.jpg', "\xFF\xD8\xFF" . 'xx')['allowed']);
        $this->assertTrue(UploadValidator::validateUpload('a.jpeg', "\xFF\xD8\xFF" . 'xx')['allowed']);
        $this->assertTrue(UploadValidator::validateUpload('a.docx', "PK\x03\x04" . 'xx')['allowed']);
        $this->assertTrue(UploadValidator::validateUpload('a.xlsx', "PK\x03\x04" . 'xx')['allowed']);
    }

    public function testRejectedExtension(): void
    {
        $r = UploadValidator::validateUpload('a.exe', 'MZ...');
        $this->assertFalse($r['allowed']);
        $this->assertStringContainsString('PDF, PNG, JPG, JPEG, DOCX, XLSX', $r['reason']);
    }

    public function testMagicMismatch(): void
    {
        $r = UploadValidator::validateUpload('a.pdf', "\xFF\xD8\xFF" . 'xx');
        $this->assertFalse($r['allowed']);
        $this->assertStringContainsString('Magic bytes', $r['reason']);
    }

    public function testShortBytes(): void
    {
        $this->assertFalse(UploadValidator::validateUpload('a.png', 'x')['allowed']);
    }
}
