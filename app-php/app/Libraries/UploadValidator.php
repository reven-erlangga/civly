<?php

namespace App\Libraries;

/**
 * Validasi upload — port dari app/src/services/upload_validator.rs.
 * Tidak ada aturan ukuran di sini (cap 50 MB ada di handler).
 */
class UploadValidator
{
    /** @var array<string, list<int>> ekstensi => prefix magic bytes */
    private const TYPES = [
        'pdf'  => [0x25, 0x50, 0x44, 0x46],
        'png'  => [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A],
        'jpg'  => [0xFF, 0xD8, 0xFF],
        'jpeg' => [0xFF, 0xD8, 0xFF],
        'docx' => [0x50, 0x4B, 0x03, 0x04],
        'xlsx' => [0x50, 0x4B, 0x03, 0x04],
    ];

    public static function extension(string $fileName): string
    {
        $pos = strrpos($fileName, '.');

        return $pos === false ? '' : strtolower(substr($fileName, $pos + 1));
    }

    public static function validateExtension(string $fileName): bool
    {
        return isset(self::TYPES[self::extension($fileName)]);
    }

    public static function validateMagicBytes(string $fileName, string $bytes): bool
    {
        $ext = self::extension($fileName);
        if (! isset(self::TYPES[$ext])) {
            return false;
        }
        $magic = self::TYPES[$ext];
        if (strlen($bytes) < count($magic)) {
            return false;
        }
        foreach ($magic as $i => $b) {
            if (ord($bytes[$i]) !== $b) {
                return false;
            }
        }

        return true;
    }

    /** @return array{allowed: bool, reason?: string} */
    public static function validateUpload(string $fileName, string $bytes): array
    {
        if (! self::validateExtension($fileName)) {
            return [
                'allowed' => false,
                'reason'  => "File type not allowed: '{$fileName}'. Allowed types: PDF, PNG, JPG, JPEG, DOCX, XLSX",
            ];
        }
        if (! self::validateMagicBytes($fileName, $bytes)) {
            return [
                'allowed' => false,
                'reason'  => "File content does not match the declared extension: '{$fileName}'. Magic bytes validation failed.",
            ];
        }

        return ['allowed' => true];
    }
}
