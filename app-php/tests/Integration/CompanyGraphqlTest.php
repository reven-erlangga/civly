<?php

namespace Tests\Integration;

final class CompanyGraphqlTest extends ApiTestCase
{
    public function testCompaniesSeed(): void
    {
        $res  = $this->gql('{ companies { code name email { censored type } } }');
        $list = $this->assertGqlOk($res, 'companies');
        $this->assertGreaterThanOrEqual(4, count($list));
        $this->assertContains('CMP-A', array_column($list, 'code'));
    }

    public function testCompanyDetailWithRelations(): void
    {
        $res = $this->gql('{ company(id: "a0000000-0000-0000-0000-000000000001") { name phone { censored } fax { censored } } }');
        $c   = $this->assertGqlOk($res, 'company');
        $this->assertSame('PT Citra Mekar Perkasa', $c['name']);
        $this->assertSame('6281****5678', $c['phone']['censored']);
    }

    public function testCompanyNotFound(): void
    {
        $res = $this->gql('{ company(id: "00000000-0000-0000-0000-000000000000") { id } }');
        $this->assertGqlError($res, 'Company not found');
    }

    public function testCompaniesSearch(): void
    {
        $res  = $this->gql('{ companiesSearch(query: "Citra") { name } }');
        $list = $this->assertGqlOk($res, 'companiesSearch');
        $this->assertNotEmpty($list);
        $this->assertSame('PT Citra Mekar Perkasa', $list[0]['name']);
    }

    public function testCrudRoundtripWithIdempotency(): void
    {
        $key = 'test-' . uniqid();
        $q   = 'mutation { createCompany(companyData: {name: "PT Tes CRUD", email: "info@tes.co", phone: "0811"}) { id name status email { censored } phone { censored } } }';
        $a   = $this->assertGqlOk($this->gql($q, [], ['Idempotency-Key' => $key]), 'createCompany');
        $b   = $this->assertGqlOk($this->gql($q, [], ['Idempotency-Key' => $key]), 'createCompany');
        $this->assertSame($a['id'], $b['id']);
        $this->assertSame('active', $a['status']);

        $res = $this->gql('mutation($id: UUID!) { updateCompany(id: $id, companyData: {city: "Bandung"}) { id city } }', ['id' => $a['id']]);
        $this->assertSame('Bandung', $this->assertGqlOk($res, 'updateCompany')['city']);

        $res = $this->gql('mutation($id: UUID!) { deleteCompany(id: $id) }', ['id' => $a['id']]);
        $this->assertTrue($this->assertGqlOk($res, 'deleteCompany'));

        $res = $this->gql('{ company(id: "' . $a['id'] . '") { id } }');
        $this->assertGqlError($res, 'Company not found');
    }

    public function testActivitiesLogged(): void
    {
        $this->gql('mutation { createCompany(companyData: {name: "PT Log Tes"}) { id } }');
        $res  = $this->gql('{ allActivitiesFiltered(filter: {entityType: "Company"}, limit: 5) { action description } }');
        $list = $this->assertGqlOk($res, 'allActivitiesFiltered');
        $this->assertNotEmpty($list);
        $this->assertSame('CREATE', $list[0]['action']);
    }
}
