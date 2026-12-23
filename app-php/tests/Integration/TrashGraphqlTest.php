<?php

namespace Tests\Integration;

final class TrashGraphqlTest extends ApiTestCase
{
    public function testTrashRestorePermanent(): void
    {
        $p = $this->assertGqlOk(
            $this->gql('mutation { createProcurement(input: {name: "Hapus Saya", budget: 1000}) { id name } }'),
            'createProcurement'
        );
        $this->assertGqlOk($this->gql('mutation($id: UUID!) { deleteProcurement(id: $id) { id } }', ['id' => $p['id']]), 'deleteProcurement');

        $items = $this->assertGqlOk($this->gql('{ trashItems { id type name originalId } }'), 'trashItems');
        $found = [];
        foreach ($items as $i) {
            if (($i['name'] ?? '') === 'Hapus Saya') {
                $found[] = $i;
            }
        }
        $this->assertNotEmpty($found);
        $tid = $found[0]['id'];

        $r = $this->assertGqlOk($this->gql('mutation($id: String!) { restoreFromTrash(id: $id) { id type } }', ['id' => $tid]), 'restoreFromTrash');
        $this->assertSame('procurement', $r['type']);

        // hapus lagi lalu permanen
        $this->gql('mutation($id: UUID!) { deleteProcurement(id: $id) { id } }', ['id' => $p['id']]);
        $items2 = $this->assertGqlOk($this->gql('{ trashItems { id name } }'), 'trashItems');
        $tid2   = null;
        foreach ($items2 as $i) {
            if (($i['name'] ?? '') === 'Hapus Saya') {
                $tid2 = $i['id'];
            }
        }
        $this->assertNotNull($tid2);
        $this->assertTrue($this->assertGqlOk(
            $this->gql('mutation($id: String!) { permanentlyDelete(id: $id) }', ['id' => $tid2]),
            'permanentlyDelete'
        ));
    }
}
