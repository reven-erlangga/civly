# Ticket API Reference

# Tipe Data Fitur Tiket

## Objek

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

### Enum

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

## Input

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

> **Catatan:** Jika `priority` diabaikan, nilai tersebut dihitung otomatis melalui algoritma clustering berbasis kata kunci berdasarkan `title` dan `description`.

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


# Query Fitur Tiket

## `listTickets`
Mengambil daftar tiket yang cocok dengan filter yang diberikan, lengkap dengan metadata paginasi.

### Permintaan (Request)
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

### Variabel
```json
{
  "status": "open",
  "priority": "high"
}
```

---

## `ticket`
Mengambil detail satu tiket berdasarkan UUID-nya, termasuk lampiran yang di-resolve.

### Permintaan (Request)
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

### Variabel
```json
{
  "id": "d0000000-0000-0000-0000-000000000001"
}
```


# Mutasi Fitur Tiket

## `createTicket`
Mengirimkan permintaan dukungan baru (membuat tiket). Prioritas dihitung otomatis via clustering jika tidak diberikan.

### Permintaan (Request)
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

### Variabel (dengan auto-priority)
```json
{
  "input": {
    "title": "Database server down",
    "description": "Production database crash setiap 30 menit menyebabkan outage",
    "createdBy": "erlangga"
  }
}
```

> Algoritma clustering akan otomatis menetapkan prioritas **Critical** karena deskripsi mengandung "down", "crash", dan "outage" (skor: 9).

### Variabel (dengan lampiran)
```json
{
  "input": {
    "title": "Invoice PDF rendering rusak",
    "description": "PDF yang diekspor menampilkan halaman kosong",
    "priority": "MEDIUM",
    "attachmentAssetIds": ["a1b2c3d4-...", "e5f6a7b8-..."],
    "createdBy": "budi"
  }
}
```

---

## `updateTicket`
Memperbarui tiket yang ada. Hanya field yang diberikan yang akan diperbarui.

### Permintaan (Request)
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

### Variabel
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
Menghapus tiket berdasarkan UUID-nya.

### Permintaan (Request)
```graphql
mutation RemoveTicket($id: UUID!) {
  deleteTicket(id: $id)
}
```

### Variabel
```json
{
  "id": "d0000000-0000-0000-0000-000000000001"
}
```

---

## `syncTicketAttachments`
Mengganti semua ID aset lampiran pada tiket. Gunakan ini untuk manajemen lampiran yang terpisah.

### Permintaan (Request)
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

### Variabel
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

## Upload Lampiran Tiket (Alur Lengkap)

Alur yang direkomendasikan: **buat tiket terlebih dahulu**, kemudian upload lampiran via GraphQL. Mutation `uploadFile` menangani upload ke ImageKit dan pembuatan asset di server-side — tidak perlu SDK ImageKit di client.

### Langkah 1: Buat Tiket
```graphql
mutation BuatTiket($input: CreateTicketInput!) {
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
    "title": "Error halaman login",
    "description": "Tidak bisa akses halaman login di mobile"
  }
}
```

### Langkah 2: Upload Setiap File via GraphQL

Mutation `uploadFile` menerima data file base64, upload ke ImageKit di server-side, dan membuat record asset:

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
> Mengembalikan: `{ "id": "uuid-1", ... }` — simpan UUID ini. Ulangi untuk setiap file.

**Multiple files:** Panggil `uploadFile` sekali per file. Track mana yang sukses dan gagal:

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
  alert(`Gagal upload: ${failedFiles.join(', ')}. Retry dari detail tiket.`);
}
```

### Langkah 3: Sinkron Semua Lampiran ke Tiket

```graphql
mutation SinkronLampiran($ticketId: UUID!, $assetIds: [UUID!]!) {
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
  "ticketId": "ticket-uuid-dari-langkah-1",
  "assetIds": ["uuid-1", "uuid-2", "uuid-3"]
}
```

> Hanya file yang berhasil diunggah yang dilampirkan. Lihat halaman [Alur](../../developer/features/ticket) untuk diagram detail dan skenario penanganan kesalahan.
