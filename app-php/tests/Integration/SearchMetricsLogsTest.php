<?php

namespace Tests\Integration;

final class SearchMetricsLogsTest extends ApiTestCase
{
    public function testSmartSearch(): void
    {
        $res = $this->gql('{ smartSearch(input: {query: "x"}) { id } }');
        $this->assertSame([], $this->assertGqlOk($res, 'smartSearch'));

        $res  = $this->gql('{ smartSearch(input: {query: "Citra"}) { title category icon path subtitle } }');
        $list = $this->assertGqlOk($res, 'smartSearch');
        $this->assertNotEmpty($list);
        $this->assertSame('Companies', $list[0]['category']);
    }

    public function testMetricsAndLogs(): void
    {
        $res = $this->gql('{ metrics { memoryMb } logs }');
        $m   = $this->assertGqlOk($res, 'metrics');
        $this->assertGreaterThan(0, $m['memoryMb']);
        $this->assertIsArray($this->assertGqlOk($res, 'logs'));
    }
}
