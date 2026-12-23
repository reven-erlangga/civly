<?php

namespace Tests\Integration;

final class DocumentMiscTest extends ApiTestCase
{
    public function testCreateAndByIds(): void
    {
        $d = $this->assertGqlOk(
            $this->gql('mutation { createDocument(input: {fileName: "a.pdf", filePath: "/x/a.pdf", fileUrl: "https://x/a.pdf", fileSize: 10, fileType: "application/pdf"}) { id fileName extractedText } }'),
            'createDocument'
        );
        $this->assertSame('a.pdf', $d['fileName']);
        $res = $this->gql('query($ids: [UUID!]!) { documentsByIds(ids: $ids) { id } }', ['ids' => [$d['id']]]);
        $this->assertCount(1, $this->assertGqlOk($res, 'documentsByIds'));
    }

    public function testUploadAuthAndCompress(): void
    {
        $a = $this->assertGqlOk($this->gql('{ uploadAuth { token expire signature publicKey } }'), 'uploadAuth');
        $this->assertSame('', $a['token']);

        $pdf = \Tests\Unit\PdfTest::minimalPdf('TesKompres');
        $res = $this->gql('mutation($b: String!) { compressPdf(pdfBase64: $b) }', ['b' => base64_encode($pdf)]);
        $out = base64_decode($this->assertGqlOk($res, 'compressPdf'));
        $this->assertStringStartsWith('%PDF-', $out);
    }

    public function testUpdaterReleases(): void
    {
        $r = $this->assertGqlOk(
            $this->gql('mutation { createRelease(input: {version: "1.0.0", platform: "linux-x64", url: "https://x/u", signature: "s"}) { id version } }'),
            'createRelease'
        );
        $list = $this->assertGqlOk($this->gql('{ releases { version platform } }'), 'releases');
        $this->assertNotEmpty($list);
        $this->assertTrue($this->assertGqlOk(
            $this->gql('mutation($id: UUID!) { deleteRelease(id: $id) }', ['id' => $r['id']]),
            'deleteRelease'
        ));
    }
}
