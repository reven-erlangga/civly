# Ticket API Reference

# Ticket Feature Types

## Objects

### Ticket
```graphql
type Ticket {
  id: UUID!
  title: String!
  description: String
  status: TicketStatus!
  priority: TicketPriority!
  companyId: UUID
  attachmentAssetIds: [UUID!]!
  createdBy: String!
  createdAt: DateTime
  updatedAt: DateTime
  attachments: [Attachment!]!
}
```

### Attachment
```graphql
type Attachment {
  id: UUID!
  name: String!
  filePath: String!
  fileSize: Int!
  mimeType: String!
  createdAt: DateTime
}
```

### Enums

```graphql
enum TicketStatus {
  OPEN
  IN_PROGRESS
  RESOLVED
  CLOSED
}

enum TicketPriority {
  LOW
  MEDIUM
  HIGH
  CRITICAL
}
```

### PaginatedTickets
```graphql
type PaginatedTickets {
  data: [Ticket!]!
  page: Int!
  limit: Int!
  total: Int!
  totalPages: Int!
}
```

## Inputs

### CreateTicketInput
```graphql
input CreateTicketInput {
  title: String!
  description: String
  status: TicketStatus
  priority: TicketPriority
  companyId: UUID
  attachmentAssetIds: [UUID!]
  createdBy: String
}
```

> **Note:** If `priority` is omitted, it is auto-computed via the keyword-based clustering algorithm based on `title` and `description`.

### UpdateTicketInput
```graphql
input UpdateTicketInput {
  title: String
  description: String
  status: TicketStatus
  priority: TicketPriority
  attachmentAssetIds: [UUID!]
}
```


# Ticket Feature Queries

## `listTickets`
Fetches a list of tickets matching filters, with pagination metadata.

### Request
```graphql
query SearchTickets($status: String, $priority: String) {
  listTickets(page: 1, limit: 10, sort: "-created_at", filterStatus: $status, filterPriority: $priority) {
    page
    limit
    total
    totalPages
    data {
      id
      title
      status
      priority
      attachmentAssetIds
      attachments {
        id
        name
        filePath
        mimeType
      }
    }
  }
}
```

### Variables
```json
{
  "status": "open",
  "priority": "high"
}
```

---

## `ticket`
Fetches a single ticket record by its UUID, including resolved attachments.

### Request
```graphql
query ViewTicket($id: UUID!) {
  ticket(id: $id) {
    id
    title
    description
    status
    priority
    attachmentAssetIds
    attachments {
      id
      name
      filePath
      fileSize
      mimeType
    }
    createdBy
    createdAt
    updatedAt
  }
}
```

### Variables
```json
{
  "id": "d0000000-0000-0000-0000-000000000001"
}
```


# Ticket Feature Mutations

## `createTicket`
Submits a support request. Priority is auto-computed via clustering if not provided.

### Request
```graphql
mutation OpenTicket($input: CreateTicketInput!) {
  createTicket(ticketData: $input) {
    id
    title
    status
    priority
    attachmentAssetIds
    createdBy
  }
}
```

### Variables (with auto-priority)
```json
{
  "input": {
    "title": "Database server down",
    "description": "Production database crash every 30 minutes causing outage",
    "createdBy": "erlangga"
  }
}
```

> The clustering algorithm will auto-assign **Critical** priority because the description contains "down", "crash", and "outage" (score: 9).

### Variables (with attachments)
```json
{
  "input": {
    "title": "Invoice PDF rendering broken",
    "description": "Exported PDFs show blank pages",
    "priority": "MEDIUM",
    "attachmentAssetIds": ["a1b2c3d4-...", "e5f6a7b8-..."],
    "createdBy": "budi"
  }
}
```

---

## `updateTicket`
Updates an existing ticket. Only provided fields are overwritten.

### Request
```graphql
mutation ResolveTicket($id: UUID!, $input: UpdateTicketInput!) {
  updateTicket(id: $id, ticketData: $input) {
    id
    title
    status
    priority
  }
}
```

### Variables
```json
{
  "id": "d0000000-0000-0000-0000-000000000001",
  "input": {
    "status": "RESOLVED"
  }
}
```

---

## `deleteTicket`
Deletes a ticket by its UUID.

### Request
```graphql
mutation RemoveTicket($id: UUID!) {
  deleteTicket(id: $id)
}
```

### Variables
```json
{
  "id": "d0000000-0000-0000-0000-000000000001"
}
```

---

## `syncTicketAttachments`
Replaces all attachment asset IDs on a ticket. Use this for dedicated attachment management.

### Request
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

### Variables
```json
{
  "ticketId": "d0000000-0000-0000-0000-000000000001",
  "assetIds": [
    "11111111-1111-1111-1111-111111111111",
    "22222222-2222-2222-2222-222222222222"
  ]
}
```

---

## Uploading Ticket Attachments (Complete Flow)

The recommended flow is: **create ticket first**, then upload attachments via GraphQL. The `uploadFile` mutation handles ImageKit upload and asset creation server-side — no client-side ImageKit SDK needed.

### Step 1: Create Ticket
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
    "title": "Login page error",
    "description": "Cannot access login page on mobile"
  }
}
```

### Step 2: Upload Each File via GraphQL

The `uploadFile` mutation accepts base64-encoded file data, uploads to ImageKit server-side, and creates an asset record:

```graphql
mutation UploadFile($input: UploadFileInput!) {
  uploadFile(input: $input) {
    id
    name
    filePath
    fileSize
    mimeType
  }
}
```
```json
{
  "input": {
    "fileBase64": "iVBORw0KGgoAAAANSUhEUg...",
    "fileName": "screenshot.png",
    "mimeType": "image/png"
  }
}
```
> Returns: `{ "id": "uuid-1", ... }` — save this UUID. Repeat for each file.

**Multiple files:** Call `uploadFile` once per file. Track which succeed and which fail:

```javascript
const files = [file1, file2, file3];
const uploadedAssetIds = [];
const failedFiles = [];

for (const file of files) {
  try {
    const base64 = await fileToBase64(file);
    const asset = await graphqlMutation('uploadFile', {
      fileBase64: base64,
      fileName: file.name,
      mimeType: file.type
    });
    uploadedAssetIds.push(asset.id);
  } catch (err) {
    failedFiles.push(file.name);
  }
}

if (failedFiles.length > 0) {
  alert(`Failed to upload: ${failedFiles.join(', ')}. Retry from ticket detail.`);
}
```

### Step 3: Sync All Attachments to Ticket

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
      fileSize
      mimeType
    }
  }
}
```
```json
{
  "ticketId": "ticket-uuid-from-step-1",
  "assetIds": ["uuid-1", "uuid-2", "uuid-3"]
}
```

> Only successfully uploaded files are attached. See the [Flow](../../developer/features/ticket) page for detailed diagrams and error handling scenarios.


