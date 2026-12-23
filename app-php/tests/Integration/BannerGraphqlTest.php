<?php

namespace Tests\Integration;

final class BannerGraphqlTest extends ApiTestCase
{
    public function testCrudAndActive(): void
    {
        $c = $this->assertGqlOk(
            $this->gql('mutation { createBanner(input: {title: "B1", content: "isi"}) { id title isActive } }'),
            'createBanner'
        );
        $this->assertTrue($c['isActive']);

        $a = $this->assertGqlOk($this->gql('{ activeBanners { id title } }'), 'activeBanners');
        $this->assertNotEmpty($a);

        $this->assertTrue($this->assertGqlOk(
            $this->gql('mutation($id: UUID!) { markBannerViewed(bannerId: $id) }', ['id' => $c['id']], ['X-Machine-UUID' => 'pc-9']),
            'markBannerViewed'
        ));

        $t = $this->assertGqlOk(
            $this->gql('mutation($id: UUID!) { toggleBannerActive(id: $id, isActive: false) { isActive } }', ['id' => $c['id']]),
            'toggleBannerActive'
        );
        $this->assertFalse($t['isActive']);

        $this->assertTrue($this->assertGqlOk(
            $this->gql('mutation($id: UUID!) { deleteBanner(id: $id) }', ['id' => $c['id']]),
            'deleteBanner'
        ));
    }
}
