<?php

namespace App\Libraries;

/**
 * ImageKitClient — port dari app/src/services/imagekit/ (+transform/compress/convert).
 */
class ImageKitClient
{
    private string $publicKey;
    private string $privateKey;
    private string $urlEndpoint;
    private string $uploadBaseUrl;

    public function __construct()
    {
        $this->publicKey     = (string) (getenv('IMAGEKIT_PUBLIC_KEY') ?: '');
        $this->privateKey    = (string) (getenv('IMAGEKIT_PRIVATE_KEY') ?: '');
        $this->urlEndpoint   = rtrim((string) (getenv('IMAGEKIT_URL_ENDPOINT') ?: ''), '/');
        $uploadUrl           = (string) (getenv('IMAGEKIT_UPLOAD_URL') ?: '');
        $this->uploadBaseUrl = $uploadUrl !== '' ? rtrim($uploadUrl, '/') : 'https://upload.imagekit.io';
    }

    public function isConfigured(): bool
    {
        return $this->publicKey !== '';
    }

    /**
     * @return array{fileId: string, name: string, url: string, filePath: string, size?: int}
     * @throws \RuntimeException
     */
    public function upload(string $bytes, string $fileName, ?string $folder = null): array
    {
        $curl = curl_init($this->uploadBaseUrl . '/api/v1/files/upload');
        $form = [
            'file'      => base64_encode($bytes),
            'fileName'  => $fileName,
            'publicKey' => $this->publicKey,
        ];
        if ($folder !== null) {
            $form['folder'] = $folder;
        }
        curl_setopt_array($curl, [
            CURLOPT_POST           => true,
            CURLOPT_POSTFIELDS     => http_build_query($form),
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_USERPWD        => $this->privateKey . ':',
            CURLOPT_TIMEOUT        => 60,
        ]);
        $raw  = curl_exec($curl);
        $code = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
        $err  = curl_error($curl);
        curl_close($curl);

        if ($raw === false || $raw === '') {
            throw new \RuntimeException("ImageKit network error: {$err}");
        }
        $data = json_decode((string) $raw, true);
        if ($code < 200 || $code >= 300) {
            $msg = is_array($data) ? ($data['message'] ?? $raw) : $raw;
            throw new \RuntimeException("ImageKit API error (HTTP {$code}): {$msg}");
        }

        return [
            'fileId'   => $data['fileId'] ?? '',
            'name'     => $data['name'] ?? $fileName,
            'url'      => $data['url'] ?? '',
            'filePath' => $data['filePath'] ?? '',
            'size'     => isset($data['size']) ? (int) $data['size'] : strlen($bytes),
        ];
    }

    /** @throws \RuntimeException */
    public function download(string $url): string
    {
        $curl = curl_init($url);
        curl_setopt_array($curl, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 60]);
        $raw  = curl_exec($curl);
        $code = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
        curl_close($curl);
        if ($raw === false || $code < 200 || $code >= 300) {
            throw new \RuntimeException("ImageKit download error (HTTP {$code})");
        }

        return (string) $raw;
    }

    public function delete(string $fileId): void
    {
        $curl = curl_init($this->uploadBaseUrl . '/api/v1/files/' . urlencode($fileId));
        curl_setopt_array($curl, [
            CURLOPT_CUSTOMREQUEST  => 'DELETE',
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_USERPWD        => $this->privateKey . ':',
            CURLOPT_TIMEOUT        => 30,
        ]);
        curl_exec($curl);
        $code = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
        curl_close($curl);
        if ($code === 404) {
            return; // toleransi seperti Rust
        }
        if ($code < 200 || $code >= 300) {
            throw new \RuntimeException("ImageKit delete error (HTTP {$code})");
        }
    }

    // ── URL builders (pure string, tanpa network) ─────────────────────

    public function buildUrl(string $path, string $transformation): string
    {
        return $this->urlEndpoint . '/tr:' . $transformation . ',' . ltrim($path, '/');
    }

    public function transform(string $path, int $w, int $h): string
    {
        return $this->buildUrl($path, "w-{$w},h-{$h},fo-auto,c-maintain_ratio,f-webp");
    }

    public function transformWidth(string $path, int $w): string
    {
        return $this->buildUrl($path, "w-{$w},c-at_max,f-webp");
    }

    public function transformToPreset(string $path, string $preset): string
    {
        $t = match ($preset) {
            'thumbnail' => 'w-64,h-64,fo-auto,c-maintain_ratio',
            'avatar'    => 'w-200,h-200,fo-auto,c-maintain_ratio',
            'card'      => 'w-400,h-300,fo-auto,c-maintain_ratio',
            'medium'    => 'w-800,h-600,fo-auto,c-maintain_ratio',
            'large'     => 'w-1200,c-at_max',
            default     => 'w-800,h-600,fo-auto,c-maintain_ratio',
        };

        return $this->buildUrl($path, $t . ',f-webp');
    }

    public function compress(string $path, int $quality): string
    {
        $q = max(1, min(100, $quality));

        return $this->buildUrl($path, "q-{$q},f-webp");
    }

    public function compressAndTransform(string $path, int $quality, int $w, int $h): string
    {
        $q = max(1, min(100, $quality));

        return $this->buildUrl($path, "w-{$w},h-{$h},q-{$q},fo-auto,c-maintain_ratio,f-webp");
    }

    public function compressMaximum(string $path): string
    {
        return $this->buildUrl($path, 'q-20,fo-auto,c-maintain_ratio,f-webp');
    }

    public function convertToWebp(string $path): string
    {
        return $this->buildUrl($path, 'f-webp');
    }

    public function convertWithQuality(string $path, int $quality): string
    {
        $q = max(1, min(100, $quality));

        return $this->buildUrl($path, "q-{$q},f-webp");
    }

    public function convertToWebpLossless(string $path): string
    {
        return $this->buildUrl($path, 'q-100,lo-true,f-webp');
    }

    public function getFormatVariants(string $path): array
    {
        return [
            'webp'     => $this->convertToWebp($path),
            'original' => $this->urlEndpoint . '/' . ltrim($path, '/'),
        ];
    }
}
