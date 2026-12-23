<?php

namespace Tests\Unit;

use App\Libraries\VersionCompare;
use CodeIgniter\Test\CIUnitTestCase;

/** Port dari updater compare_versions. */
final class VersionCompareTest extends CIUnitTestCase
{
    public function testCompare(): void
    {
        $this->assertSame(1, VersionCompare::compare('1.10.0', '1.9.9'));
        $this->assertSame(-1, VersionCompare::compare('2.0', '2.0.1'));
        $this->assertSame(0, VersionCompare::compare('1.2', '1.2.0'));
        $this->assertSame(0, VersionCompare::compare('1.x', '1.0'));
        $this->assertSame(-1, VersionCompare::compare('0.9', '1.0.0'));
    }
}
