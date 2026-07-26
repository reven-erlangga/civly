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

## Image Upload Best Practice for Ticket Attachments

The recommended pattern uses **create ticket first**, then upload attachments. This ensures the ticket is always saved even if some file uploads fail. Failed uploads trigger an error alert, allowing the user to retry.

### Complete Flow

```mermaid
sequenceDiagram
    participant Client as Frontend Client
    participant GQL as GraphQL API
    participant IK as ImageKit CDN
    participant DB as PostgreSQL

    rect rgb(240, 248, 255)
    Note over Client,DB: Phase 1: Create Ticket (always first)
    Client->>GQL: mutation { createTicket(input: { title, description }) }
    GQL->>DB: INSERT INTO tickets (id, title, description, ...)
    DB-->>GQL: Ticket { id: UUID }
    GQL-->>Client: Ticket saved, id returned
    end

    rect rgb(240, 255, 240)
    Note over Client,IK: Phase 2: Upload Each File (parallel)
    loop For each file
        Client->>GQL: query { uploadAuth }
        GQL-->>Client: { token, signature, expire, publicKey }
        Client->>IK: POST /api/v2/files (with auth params + file)
        alt Upload success
            IK-->>Client: { fileId, url, name, filePath }
        else Upload fails
            IK-->>Client: Error
            Note over Client: Show error alert, mark as failed
        end
    end
    end

    rect rgb(255, 248, 240)
    Note over Client,DB: Phase 3: Create Asset Records (successful uploads only)
    loop For each successful upload
        Client->>GQL: mutation { createAsset(name, filePath, fileSize, mimeType) }
        GQL->>DB: INSERT INTO assets (id, name, file_path, ...)
        DB-->>GQL: Asset { id: UUID }
    end
    end

    rect rgb(248, 240, 255)
    Note over Client,DB: Phase 4: Sync All Attachments to Ticket
    Client->>GQL: mutation { syncTicketAttachments(ticketId, [uuid1, uuid2, ...]) }
    GQL->>DB: UPDATE tickets SET attachment_asset_ids = UUID[]
    DB-->>GQL: Updated ticket
    GQL-->>Client: Ticket { attachments { id, name, filePath, mimeType } }
    end
```

### Why Client-Direct Upload?

| Concern | Solution |
|---------|----------|
| **Backend bandwidth** | Files go directly to ImageKit CDN, not through Rocket |
| **Backend memory** | No large file buffers in Rust process |
| **Scalability** | ImageKit handles concurrent uploads and CDN delivery |
| **Security** | HMAC-signed tokens expire after 30 minutes |

### Data Model

```
tickets.attachment_asset_ids  UUID[]   →   assets.id  UUID
         ["uuid-1", "uuid-2"]    ←→    asset row 1, asset row 2
```

The `attachment_asset_ids` column stores a minimal array of UUIDs. The actual file metadata (name, path, size, mime_type) lives in the `assets` table and is resolved via the `attachments` GraphQL field on `Ticket`.

### Resolving Attachments

When querying a ticket, the `attachments` field automatically resolves the full asset records:

```graphql
query {
  ticket(id: "...") {
    title
    attachmentAssetIds       # ["uuid-1", "uuid-2"]
    attachments {            # Full resolved records
      id
      name
      filePath
      fileSize
      mimeType
    }
  }
}
```

### Step-by-Step Mutation Examples

#### Phase 1: Create Ticket First
```graphql
mutation OpenTicket($input: CreateTicketInput!) {
  createTicket(ticketData: $input) {
    id
    title
    status
    priority
  }
}
```
```json
{
  "input": {
    "title": "Login page broken",
    "description": "Cannot access login page on mobile"
  }
}
```
> Returns: `{ "id": "ticket-uuid", ... }` — ticket is saved. Now upload attachments.

#### Phase 2: Get Upload Token
```graphql
query GetUploadAuth {
  uploadAuth {
    token
    signature
    expire
    publicKey
  }
}
```

#### Phase 3: Upload to ImageKit (client-side, per file)
```javascript
// Upload each file individually
const files = [file1, file2, file3]; // multiple files
const uploadedAssetIds = [];
const failedFiles = [];

for (const file of files) {
  try {
    // Get fresh token per upload
    const { token, signature, expire, publicKey } = await getUploadAuth();
    
    const formData = new FormData();
    formData.append('file', file, file.name);
    formData.append('fileName', file.name);
    formData.append('publicKey', publicKey);
    formData.append('signature', signature);
    formData.append('expire', expire);
    formData.append('token', token);

    const res = await fetch('https://upload.imagekit.io/api/v2/files', {
      method: 'POST',
      body: formData
    });
    
    if (!res.ok) throw new Error('Upload failed');
    const { fileId, url, name, filePath } = await res.json();

    // Create asset record immediately
    const asset = await createAsset({ name, filePath, fileSize: file.size, mimeType: file.type });
    uploadedAssetIds.push(asset.id);
  } catch (err) {
    failedFiles.push(file.name); // track failures for alert
  }
}

// Show error alert if any failed
if (failedFiles.length > 0) {
  alert(`Failed to upload: ${failedFiles.join(', ')}. You can retry from ticket detail.`);
}
```

#### Phase 4: Sync All Attachments to Ticket
```graphql
mutation SyncAttachments($ticketId: UUID!, $assetIds: [UUID!]!) {
  syncTicketAttachments(ticketId: $ticketId, assetIds: $assetIds) {
    id
    title
    attachmentAssetIds
    attachments {
      id
      name
      filePath
      mimeType
    }
  }
}
```
```json
{
  "ticketId": "ticket-uuid",
  "assetIds": ["uuid-1", "uuid-2", "uuid-3"]
}
```
> All successfully uploaded files are now attached to the ticket.

## Key Capabilities
- **Client Direct Uploads**: Bypasses Rocket servers for file uploads, creating secure ImageKit tokens to scale traffic.
- **PDF Optimizations**: Leverages low-level parsing using the `lopdf` Rust library to reduce file size.
- **Asset Attachment Pattern**: UUID array references keep ticket records minimal while supporting rich file metadata resolution.
