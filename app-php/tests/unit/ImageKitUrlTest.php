<?php

namespace Tests\Unit;

use App\Libraries\ImageKitClient;
use CodeIgniter\Test\CIUnitTestCase;

/** ImageKit URL builders (pure string). */
final class ImageKitUrlTest extends CIUnitTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        putenv('IMAGEKIT_URL_ENDPOINT=https://ik.imagekit.io/demo');
    }

    public function testBuilders(): void
    {
        $ik = new ImageKitClient();
        $this->assertSame(
            'https://ik.imagekit.io/demo/tr:w-400,h-300,fo-auto,c-maintain_ratio,f-webp,x.jpg',
            $ik->transform('x.jpg', 400, 300)
        );
        $this->assertSame(
            'https://ik.imagekit.io/demo/tr:q-60,f-webp,x.jpg',
            $ik->compress('x.jpg', 60)
        );
        $this->assertSame(
            'https://ik.imagekit.io/demo/tr:q-20,fo-auto,c-maintain_ratio,f-webp,x.jpg',
            $ik->compressMaximum('x.jpg')
        );
        $v = $ik->getFormatVariants('x.jpg');
        $this->assertSame('https://ik.imagekit.io/demo/tr:f-webp,x.jpg', $v['webp']);
        $this->assertSame('https://ik.imagekit.io/demo/x.jpg', $v['original']);
    }
}
