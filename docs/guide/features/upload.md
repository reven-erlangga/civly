# Upload & Compression

The Upload feature handles file attachments:

- Generates secure **ImageKit direct upload tokens** (REST `POST /api/upload`).
- Compresses large **PDF files** using base64 stream processing.
- Provides the pattern for attaching uploaded files to entities such as procurement documents and document records.

## Desktop Workflow

1. In a procurement detail, drag files into the **Dokumen & Berkas** dropzone.
2. Licensed: files upload to ImageKit via the backend; metadata (name, size, mime) is saved and the document URL is returned.
3. The document list shows the file with open/share/print/delete actions.

> [!IMPORTANT]
> The upload endpoint has **no auth guard** — treat the token as the access control mechanism.
