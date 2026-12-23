<?php

namespace Tests\Integration;

final class ProcurementGraphqlTest extends ApiTestCase
{
    public function testCatalogCrud(): void
    {
        $ct = $this->assertGqlOk(
            $this->gql('mutation { createClientType(input: {name: "CT-Tes"}) { id name } }'),
            'createClientType'
        );
        $cl = $this->assertGqlOk(
            $this->gql('mutation($id: UUID!) { createClient(input: {name: "Klien Tes", clientTypeId: $id}) { id name clientTypeId } }', ['id' => $ct['id']]),
            'createClient'
        );
        $this->assertSame($ct['id'], $cl['clientTypeId']);

        $pt = $this->assertGqlOk(
            $this->gql('mutation { createProcurementType(input: {name: "PT-Tes", codePrefix: "TES"}) { id codePrefix } }'),
            'createProcurementType'
        );
        $pf = $this->assertGqlOk(
            $this->gql('mutation($id: UUID!) { createProcurementForm(input: {name: "Form Tes", procurementTypeId: $id, schema: {a: 1}}) { id schema } }', ['id' => $pt['id']]),
            'createProcurementForm'
        );
        $this->assertSame(['a' => 1], $pf['schema']);
    }

    public function testProcurementCrudWithSubresources(): void
    {
        $p = $this->assertGqlOk(
            $this->gql('mutation { createProcurement(input: {name: "PR-Tes", budget: 5000000, priority: High, status: Active, materials: [{name: "Baut", quantity: 10, unit: "pcs", price: 1000}], milestones: [{name: "M1", targetDate: "2026-12-31", progress: 0, status: "pending"}]}) { id code name status priority budget materials { name quantity } milestones { name } } }'),
            'createProcurement'
        );
        $this->assertMatchesRegularExpression('/^PRQ-\d{8}-[0-9A-F]{6}$/', $p['code']);
        $this->assertSame('High', $p['priority']);
        $this->assertSame('Baut', $p['materials'][0]['name']);

        $d = $this->assertGqlOk(
            $this->gql('mutation($id: UUID!) { addProcurementDocument(procurementId: $id, input: {url: "https://x/f.pdf", meta: {file_name: "f.pdf", file_size: 5, mime_type: "application/pdf"}}) { id documentName fileSize mimeType meta } }', ['id' => $p['id']]),
            'addProcurementDocument'
        );
        $this->assertSame('f.pdf', $d['documentName']);
        $this->assertSame(5, $d['fileSize']);

        $m = $this->assertGqlOk(
            $this->gql('mutation($id: UUID!) { addProcurementMilestone(procurementId: $id, input: {name: "M2"}) { id name status } }', ['id' => $p['id']]),
            'addProcurementMilestone'
        );
        $mu = $this->assertGqlOk(
            $this->gql('mutation($id: UUID!) { updateProcurementMilestone(id: $id, input: {progress: 50}) { progress description } }', ['id' => $m['id']]),
            'updateProcurementMilestone'
        );
        $this->assertSame(50, $mu['progress']);

        $a = $this->assertGqlOk(
            $this->gql('mutation($id: UUID!) { addProcurementAsset(procurementId: $id, input: {assetName: "Laptop", quantity: 2}) { id assetName quantity } }', ['id' => $p['id']]),
            'addProcurementAsset'
        );
        $this->assertSame(2, $a['quantity']);

        $det = $this->assertGqlOk(
            $this->gql('query($id: UUID!) { procurementDetail(id: $id) { id code } }', ['id' => $p['id']]),
            'procurementDetail'
        );
        $this->assertSame($p['code'], $det['code']);

        $acts = $this->assertGqlOk(
            $this->gql('query($id: UUID!) { procurementActivities(procurementId: $id) { action } }', ['id' => $p['id']]),
            'procurementActivities'
        );
        $this->assertNotEmpty($acts);

        $this->assertTrue($this->assertGqlOk(
            $this->gql('mutation($id: UUID!) { deleteProcurementMilestone(id: $id) }', ['id' => $m['id']]),
            'deleteProcurementMilestone'
        ));
        $this->assertTrue($this->assertGqlOk(
            $this->gql('mutation($id: UUID!) { deleteProcurementAsset(id: $id) }', ['id' => $a['id']]),
            'deleteProcurementAsset'
        ));
        $this->assertTrue($this->assertGqlOk(
            $this->gql('mutation($id: UUID!) { deleteProcurementDocument(id: $id) }', ['id' => $d['id']]),
            'deleteProcurementDocument'
        ));
    }

    public function testDuplicateNamePerClient(): void
    {
        $cl = $this->assertGqlOk(
            $this->gql('mutation { createClient(input: {name: "Klien Unik"}) { id } }'),
            'createClient'
        );
        $q = 'mutation($cid: UUID!) { createProcurement(input: {name: "Sama", budget: 1, clientId: $cid}) { id } }';
        $this->assertGqlOk($this->gql($q, ['cid' => $cl['id']]), 'createProcurement');
        $this->assertGqlError($this->gql($q, ['cid' => $cl['id']]), 'already exists for the client');
    }

    public function testOfficerWithContacts(): void
    {
        $o = $this->assertGqlOk(
            $this->gql('mutation { createOfficer(input: {name: "Pak Tes", email: "pak@tes.id", phone: "081234", nip: "112233445566"}) { id name email { censored } phone { censored } } }'),
            'createOfficer'
        );
        $this->assertStringContainsString('***@tes.id', $o['email']['censored']);
        $det = $this->assertGqlOk(
            $this->gql('query($id: UUID!) { officerDetail(id: $id) { name email { censored } } }', ['id' => $o['id']]),
            'officerDetail'
        );
        $this->assertSame('Pak Tes', $det['name']);
    }
}
