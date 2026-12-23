<?php

namespace Tests\Integration;

final class BackupGraphqlTest extends ApiTestCase
{
    public function testTriggerRestoreDelete(): void
    {
        $b  = $this->assertGqlOk($this->gql('{ backups { id } }'), 'backups');
        $n0 = count($b);

        $t = $this->assertGqlOk($this->gql('mutation { triggerBackup { id filename fileSize status } }'), 'triggerBackup');
        $this->assertSame('Success', $t['status']);
        $this->assertFileExists(self::backupDir() . DIRECTORY_SEPARATOR . $t['filename']);

        $b2 = $this->assertGqlOk($this->gql('{ backups { id } }'), 'backups');
        $this->assertCount($n0 + 1, $b2);

        // buat data lalu restore → data hilang, status restored
        $c = $this->assertGqlOk(
            $this->gql('mutation { createCompany(companyData: {name: "Akan Hilang"}) { id } }'),
            'createCompany'
        );
        $this->assertTrue($this->assertGqlOk(
            $this->gql('mutation($id: UUID!) { restoreBackup(id: $id) }', ['id' => $t['id']]),
            'restoreBackup'
        ));
        $this->assertGqlError($this->gql('{ company(id: "' . $c['id'] . '") { id } }'), 'Company not found');

        $this->assertTrue($this->assertGqlOk(
            $this->gql('mutation($id: UUID!) { deleteBackup(id: $id) }', ['id' => $t['id']]),
            'deleteBackup'
        ));
    }
}
