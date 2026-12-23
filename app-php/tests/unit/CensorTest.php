<?php

namespace Tests\Unit;

use App\Features\Contact\ContactService;
use CodeIgniter\Test\CIUnitTestCase;

/** Port dari features/contact/censor.rs tests. */
final class CensorTest extends CIUnitTestCase
{
    public function testEmailLong(): void
    {
        $this->assertSame('bud***@company.id', ContactService::censor('budisantoso@company.id', 'Email'));
    }

    public function testEmailShort(): void
    {
        $this->assertSame('ab***@co.id', ContactService::censor('ab@co.id', 'Email'));
        $this->assertSame('a***@b.id', ContactService::censor('a@b.id', 'Email'));
    }

    public function testPhone(): void
    {
        $this->assertSame('****7890', ContactService::censor('+6281234567890', 'Phone'));
        $this->assertSame('****34', ContactService::censor('1234', 'Phone'));
        $this->assertSame('12', ContactService::censor('12', 'Phone'));
        $this->assertSame('****5678', ContactService::censor('021-12345678', 'Fax'));
    }
}
