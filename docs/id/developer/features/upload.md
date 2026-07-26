# Dokumentasi Developer Upload

## Aliran Arsitektur

### Pembuatan Token Unggah Langsung

```mermaid
graph TD
    A[Client meminta uploadAuth] --> B[Hasilkan Token UUID sementara]
    B --> C[Hitung waktu kedaluwarsa + 30m]
    C --> D[Inisialisasi tanda tangan HMAC SHA1 menggunakan Private Key]
    D --> E[Enkode tanda tangan dalam format heksadesimal]
    E --> F[Kembalikan token, expire, signature, dan publicKey]
```

### Kompresi PDF

```mermaid
graph TD
    G[Client mengirim payload PDF base64] --> H[Dekode string Base64 menjadi bytes]
    H --> I[Parse dokumen PDF via lopdf]
    I --> J[Pangkas objek duplikat/tidak terpakai]
    J --> K[Kompresi ulang aliran stream internal]
    K --> L[Enkode bytes hasil optimasi kembali ke Base64]
    L --> M[Kembalikan string Base64]
```

## Best Practice Upload Gambar untuk Lampiran Tiket

Pola yang direkomendasikan menggunakan **buat tiket terlebih dahulu**, kemudian upload lampiran. Ini memastikan tiket selalu tersimpan meskipun beberapa upload file gagal. Upload yang gagal akan memicu error alert, memungkinkan user untuk retry.

### Alur Lengkap

```mermaid
sequenceDiagram
    participant Client as Frontend Client
    participant GQL as GraphQL API
    participant IK as ImageKit CDN
    participant DB as PostgreSQL

    rect rgb(240, 248, 255)
    Note over Client,DB: Fase 1: Buat Tiket (selalu pertama)
    Client->>GQL: mutation { createTicket(input: { title, description }) }
    GQL->>DB: INSERT INTO tickets (id, title, description, ...)
    DB-->>GQL: Ticket { id: UUID }
    GQL-->>Client: Tiket tersimpan, id dikembalikan
    end

    rect rgb(240, 255, 240)
    Note over Client,IK: Fase 2: Upload Setiap File (paralel)
    loop Untuk setiap file
        Client->>GQL: query { uploadAuth }
        GQL-->>Client: { token, signature, expire, publicKey }
        Client->>IK: POST /api/v2/files (dengan auth params + file)
        alt Upload sukses
            IK-->>Client: { fileId, url, name, filePath }
        else Upload gagal
            IK-->>Client: Error
            Note over Client: Tampilkan error alert, tandai sebagai gagal
        end
    end
    end

    rect rgb(255, 248, 240)
    Note over Client,DB: Fase 3: Buat Record Asset (hanya upload yang sukses)
    loop Untuk setiap upload yang sukses
        Client->>GQL: mutation { createAsset(name, filePath, fileSize, mimeType) }
        GQL->>DB: INSERT INTO assets (id, name, file_path, ...)
        DB-->>GQL: Asset { id: UUID }
    end
    end

    rect rgb(248, 240, 255)
    Note over Client,DB: Fase 4: Sinkron Semua Lampiran ke Tiket
    Client->>GQL: mutation { syncTicketAttachments(ticketId, [uuid1, uuid2, ...]) }
    GQL->>DB: UPDATE tickets SET attachment_asset_ids = UUID[]
    DB-->>GQL: Tiket terupdate
    GQL-->>Client: Ticket { attachments { id, name, filePath, mimeType } }
    end
```

### Mengapa Client-Direct Upload?

| Kekhawatiran | Solusi |
|-------------|--------|
| **Bandwidth backend** | File langsung ke CDN ImageKit, tidak melalui Rocket |
| **Memori backend** | Tidak ada buffer file besar di proses Rust |
| **Skalabilitas** | ImageKit menangani upload konkuren dan pengiriman CDN |
| **Keamanan** | Token bertanda tangan HMAC kedaluwarsa setelah 30 menit |

### Model Data

```
tickets.attachment_asset_ids  UUID[]   →   assets.id  UUID
         ["uuid-1", "uuid-2"]    ←→    baris asset 1, baris asset 2
```

Kolom `attachment_asset_ids` menyimpan array UUID yang minimalis. Metadata file sebenarnya (nama, path, ukuran, mime_type) tersimpan di tabel `assets` dan di-resolve melalui field GraphQL `attachments` pada `Ticket`.

### Me-resolve Lampiran

Saat melakukan query tiket, field `attachments` otomatis me-resolve record aset lengkap:

```graphql
query {
  ticket(id: "...") {
    title
    attachmentAssetIds       # ["uuid-1", "uuid-2"]
    attachments {            # Record lengkap yang di-resolve
      id
      name
      filePath
      fileSize
      mimeType
    }
  }
}
```

### Contoh Mutation Langkah-demi-Langkah

#### Fase 1: Buat Tiket Terlebih Dahulu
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
    "title": "Halaman login rusak",
    "description": "Tidak bisa akses halaman login di mobile"
  }
}
```
> Mengembalikan: `{ "id": "ticket-uuid", ... }` — tiket tersimpan. Sekarang upload lampiran.

#### Fase 2: Dapatkan Token Upload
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

#### Fase 3: Upload ke ImageKit (sisi client, per file)
```javascript
// Upload setiap file secara individual
const files = [file1, file2, file3]; // multiple files
const uploadedAssetIds = [];
const failedFiles = [];

for (const file of files) {
  try {
    // Dapatkan token baru per upload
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
    
    if (!res.ok) throw new Error('Upload gagal');
    const { fileId, url, name, filePath } = await res.json();

    // Langsung buat record asset
    const asset = await createAsset({ name, filePath, fileSize: file.size, mimeType: file.type });
    uploadedAssetIds.push(asset.id);
  } catch (err) {
    failedFiles.push(file.name); // tracking kegagalan untuk alert
  }
}

// Tampilkan error alert jika ada yang gagal
if (failedFiles.length > 0) {
  alert(`Gagal upload: ${failedFiles.join(', ')}. Anda bisa retry dari detail tiket.`);
}
```

#### Fase 4: Sinkron Semua Lampiran ke Tiket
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
> Semua file yang berhasil diupload sekarang terlampirkan ke tiket.

## Kemampuan Utama
- **Unggah Langsung Client**: Melewati server Rocket untuk unggahan file, menghasilkan token ImageKit aman untuk menangani traffic skala besar.
- **Optimasi PDF**: Memanfaatkan parsing tingkat rendah menggunakan library Rust `lopdf` untuk mengurangi ukuran file.
- **Pola Lampiran Aset**: Referensi array UUID menjaga record tiket tetap minimalis sambil mendukung resolusi metadata file yang kaya.
