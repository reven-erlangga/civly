<?php

namespace Tests\Integration;

final class EventGraphqlTest extends ApiTestCase
{
    public function testCrud(): void
    {
        $res = $this->gql('mutation { createEvent(input: {title: "Rapat", eventDate: "2026-12-20T10:00:00Z"}) { id title eventDate projectId } }');
        $e   = $this->assertGqlOk($res, 'createEvent');
        $this->assertSame('Rapat', $e['title']);
        $this->assertNull($e['projectId']);

        // client-id reuse: kirim id yang sama → row yang sama
        $res2 = $this->gql(
            'mutation($id: UUID!) { createEvent(input: {id: $id, title: "BERUBAH", eventDate: "2026-12-20T10:00:00Z"}) { id title } }',
            ['id' => $e['id']]
        );
        $this->assertSame($e['id'], $this->assertGqlOk($res2, 'createEvent')['id']);

        $res = $this->gql('mutation($id: UUID!) { updateEvent(id: $id, input: {title: "Rapat Besar"}) { title } }', ['id' => $e['id']]);
        $this->assertSame('Rapat Besar', $this->assertGqlOk($res, 'updateEvent')['title']);

        $res = $this->gql('{ events(month: 12, year: 2026) { id title } }');
        $this->assertNotEmpty($this->assertGqlOk($res, 'events'));

        $res = $this->gql('mutation($id: UUID!) { deleteEvent(id: $id) }', ['id' => $e['id']]);
        $this->assertTrue($this->assertGqlOk($res, 'deleteEvent'));
    }

    public function testEventsByIds(): void
    {
        $a = $this->assertGqlOk($this->gql('mutation { createEvent(input: {title: "E1", eventDate: "2026-01-01T00:00:00Z"}) { id } }'), 'createEvent');
        $b = $this->assertGqlOk($this->gql('mutation { createEvent(input: {title: "E2", eventDate: "2026-01-02T00:00:00Z"}) { id } }'), 'createEvent');
        $res = $this->gql('query($ids: [UUID!]!) { eventsByIds(ids: $ids) { id title } }', ['ids' => [$a['id'], $b['id']]]);
        $this->assertCount(2, $this->assertGqlOk($res, 'eventsByIds'));
    }
}
