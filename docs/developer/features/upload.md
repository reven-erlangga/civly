# Upload Developer Docs

## Architectural Flow

### Direct Upload Token Generation

```mermaid
graph TD
    A[Client request uploadAuth] --> B[Generate temporary UUID Token]
    B --> C[Compute expiry timestamp + 30m]
    C --> D[Initialize HMAC SHA1 signature using Private Key]
    D --> E[Encode signature in hex]
    E --> F[Return token, expire, signature, and publicKey]
```

### PDF Stream Compression

```mermaid
graph TD
    G[Client sends PDF base64 payload] --> H[Decode Base64 string into bytes]
    H --> I[Parse PDF document via lopdf]
    I --> J[Prune duplicate/unused objects]
    J --> K[Re-compress internal streams]
    K --> L[Encode optimized bytes back to Base64]
    L --> M[Return Base64 string]
```

## Attachment Pattern (Procurement Documents)

The supported pattern is **save first, then attach**:

1. Create or update the procurement before uploading, so a failed upload never
   loses the record.
2. Upload each file through `POST /api/upload` (or `uploadAuth` + a direct
   ImageKit upload).
3. Persist metadata with `addProcurementDocument(procurementId, input)`.
4. Read them back with `procurement_documents` and preview them in the Doc Viewer.

```mermaid
sequenceDiagram
    participant Client as Desktop Client
    participant API as REST / GraphQL
    participant IK as ImageKit CDN
    participant DB as PostgreSQL

    Client->>API: createProcurement / updateProcurement
    API->>DB: save procurement
    Client->>API: POST /api/upload (file)
    API->>IK: upload with signed token
    IK-->>API: url, fileId
    API-->>Client: fileUrl
    Client->>API: addProcurementDocument(procurementId, input)
    API->>DB: INSERT procurement_documents
```

### Why Client-Direct Upload?

| Concern | Solution |
|---------|----------|
| **Backend bandwidth** | Files go directly to ImageKit CDN, not through Rocket |
| **Backend memory** | No large file buffers in the Rust process |
| **Scalability** | ImageKit handles concurrent uploads and CDN delivery |
| **Security** | HMAC-signed tokens expire after 30 minutes |

### Data model

```
procurement_documents.procurement_id  UUID  →  procurements.id
assets.id                             UUID  →  generic file metadata
```

Document metadata (name, type, size, mime, uploaded_by) lives in
`procurement_documents`. Generic uploaded-file metadata lives in `assets`.

## Key Capabilities

- **Extension whitelist + magic-byte validation** for PDF, PNG, JPEG, DOCX, XLSX.
- **50 MB** size limit on `POST /api/upload`.
- **PDF compression** for large files before upload.
- The upload endpoint has **no auth guard** — the signed token is the access
  control mechanism.
