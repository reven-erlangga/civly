<?php

namespace Tests\Unit;

use App\Libraries\Sanitize;
use CodeIgniter\Test\CIUnitTestCase;

/** Port dari app/src/services/sanitize.rs perilaku. */
final class SanitizeTest extends CIUnitTestCase
{
    public function testStripScriptBlock(): void
    {
        $this->assertSame('ok', Sanitize::html('<script>alert(1)</script>ok'));
        $this->assertSame('ok', Sanitize::html('<SCRIPT SRC=x></SCRIPT>ok'));
    }

    public function testStripIframeAndStyle(): void
    {
        $this->assertSame('a', Sanitize::html('a<iframe src="x">zzz</iframe>'));
        $this->assertSame('a', Sanitize::html('a<style>.x{}</style>'));
    }

    public function testStripEventAttributes(): void
    {
        $this->assertSame('<b>ok</b>', Sanitize::html('<b onclick="y()">ok</b>'));
        $this->assertSame('<b>ok</b>', Sanitize::html("<b onmouseover='y()'>ok</b>"));
        $this->assertSame('<b>ok</b>', Sanitize::html('<b ONLOAD="y()">ok</b>'));
    }

    public function testNeutralizeJavascriptProtocol(): void
    {
        $this->assertSame('<a href="#">l</a>', Sanitize::html('<a href="javascript:alert(1)">l</a>'));
        $this->assertSame("<a href='#'>l</a>", Sanitize::html("<a href='javascript:x'>l</a>"));
        $this->assertSame('<a href="#">l</a>', Sanitize::html('<a href=javascript:alert(1)>l</a>'));
    }

    public function testKeepsSafeMarkup(): void
    {
        $this->assertSame(
            '<b>Hai</b> <a href="https://x.id">a</a>',
            Sanitize::html('<b>Hai</b> <a href="https://x.id">a</a>')
        );
    }
}
