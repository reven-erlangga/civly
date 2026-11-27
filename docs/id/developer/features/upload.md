# Upload — Dokumentasi Developer

## Alur Arsitektur

### Pembuatan Token Upload Langsung

```mermaid
graph TD
    A[Client meminta uploadAuth] --> B[Generate UUID token sementara]
    B --> C[Hitung timestamp kedaluwarsa + 30m]
    C --> D[Inisialisasi signature HMAC SHA1 dengan Private Key]
    D --> E[Encode signature ke hex]
    E --> F[Kembalikan token, expire, signature, dan publicKey]
```

### Kompresi Stream PDF

```mermaid
graph TD
    G[Client mengirim payload PDF base64] --> H[Decode string Base64 menjadi byte]
    H --> I[Parse dokumen PDF via lopdf]
    I --> J[Buang objek duplikat/tidak terpakai]
    J --> K[Kompres ulang stream internal]
    K --> L[Encode byte hasil optimasi ke Base64]
    L --> M[Kembalikan string Base64]
```

## Pola Lampiran (Dokumen Pengadaan)

Pola yang didukung adalah **simpan dulu, lampirkan kemudian**:

1. Buat atau update pengadaan sebelum upload, agar kegagalan upload tidak
   menghilangkan record.
2. Upload tiap berkas melalui `POST /api/upload` (atau `uploadAuth` + upload
   langsung ke ImageKit).
3. Simpan metadata dengan `addProcurementDocument(procurementId, input)`.
4. Baca kembali lewat `procurement_documents` dan tampilkan di Doc Viewer.

```mermaid
sequenceDiagram
    participant Client as Desktop Client
    participant API as REST / GraphQL
    participant IK as ImageKit CDN
    participant DB as PostgreSQL

    Client->>API: createProcurement / updateProcurement
    API->>DB: simpan pengadaan
    Client->>API: POST /api/upload (berkas)
    API->>IK: upload dengan token bertanda tangan
    IK-->>API: url, fileId
    API-->>Client: fileUrl
    Client->>API: addProcurementDocument(procurementId, input)
    API->>DB: INSERT procurement_documents
```

### Mengapa Upload Langsung dari Klien?

| Aspek | Solusi |
|-------|--------|
| **Bandwidth backend** | Berkas langsung ke CDN ImageKit, bukan melalui Rocket |
| **Memori backend** | Tidak ada buffer berkas besar di proses Rust |
| **Skalabilitas** | ImageKit menangani upload bersamaan dan pengiriman CDN |
| **Keamanan** | Token HMAC kedaluwarsa setelah 30 menit |

### Model data

```
procurement_documents.procurement_id  UUID  →  procurements.id
assets.id                             UUID  →  metadata berkas generik
```

Metadata dokumen (nama, tipe, ukuran, mime, uploaded_by) tersimpan di
`procurement_documents`. Metadata berkas umum tersimpan di `assets`.

## Kemampuan Utama

- **Whitelist ekstensi + validasi magic byte** untuk PDF, PNG, JPEG, DOCX, XLSX.
- Batas ukuran **50 MB** pada `POST /api/upload`.
- **Kompresi PDF** untuk berkas besar sebelum upload.
- Endpoint upload **tanpa guard auth** — token bertanda tangan adalah mekanisme
  kontrol aksesnya.
