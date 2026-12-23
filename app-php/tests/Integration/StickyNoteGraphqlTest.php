<?php

namespace Tests\Integration;

final class StickyNoteGraphqlTest extends ApiTestCase
{
    private array $fp = ['X-Machine-UUID' => 'pc-1', 'X-CPU-ID' => 'cpu-1'];

    public function testFingerprintRequired(): void
    {
        $this->assertGqlError($this->gql('{ listAllStickyNotes { id } }'), 'PC fingerprint not provided');
    }

    public function testScopedCrud(): void
    {
        $c = $this->assertGqlOk(
            $this->gql('mutation { createStickyNote(input: {title: "t1", content: "c1"}) { id pcFingerprint } }', [], $this->fp),
            'createStickyNote'
        );
        $this->assertSame('pc-1:cpu-1', $c['pcFingerprint']);

        // PC lain tidak melihat & tidak bisa mengubah
        $other = ['X-Machine-UUID' => 'pc-2'];
        $this->assertSame([], $this->assertGqlOk($this->gql('{ listAllStickyNotes { id } }', [], $other), 'listAllStickyNotes'));
        $this->assertGqlError(
            $this->gql('mutation($id: UUID!) { deleteStickyNote(id: $id) }', ['id' => $c['id']], $other),
            'does not belong to this PC'
        );

        $u = $this->assertGqlOk(
            $this->gql('mutation($id: UUID!) { updateStickyNote(input: {id: $id, title: "t2"}) { title content } }', ['id' => $c['id']], $this->fp),
            'updateStickyNote'
        );
        $this->assertSame('t2', $u['title']);

        $this->assertTrue($this->assertGqlOk(
            $this->gql('mutation { deleteAllStickyNotes }', [], $this->fp),
            'deleteAllStickyNotes'
        ));
        $this->assertSame([], $this->assertGqlOk($this->gql('{ listAllStickyNotes { id } }', [], $this->fp), 'listAllStickyNotes'));
    }
}
