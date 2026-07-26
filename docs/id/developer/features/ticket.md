# Dokumentasi Developer Ticket

Fitur Tiket menyediakan sistem helpdesk layanan dukungan untuk melaporkan, mengkategorikan, dan melacak masalah dengan paginasi, pengurutan, filter, status transisi, **prioritas otomatis (clustering)**, dan **lampiran berbasis aset**. Mengikuti arsitektur **NestJS-style** dengan pemisahan tanggung jawab yang jelas (Controller → Service → Database).

## Arsitektur

```mermaid
graph LR
    subgraph Controller
        A[TicketQuery] --> B[TicketService]
        C[TicketMutation] --> B
    end
    subgraph Service
        B --> D[(PostgreSQL)]
        B --> E[Priority Clustering]
        B --> F[HasAttachments Trait]
    end
    subgraph Sistem Aset
        F --> G[Tabel Assets]
        G --> H[ImageKit Uploads]
    end
```

## Struktur Modul

| File | Peran | Deskripsi |
|------|-------|-----------|
| `src/features/ticket/types.rs` | Tipe & Trait | Enum, model Ticket, DTO, trait HasAttachments, impl Paginable |
| `src/features/ticket/service.rs` | Logika Bisnis | Operasi CRUD, clustering prioritas, sinkronisasi lampiran, tes |
| `src/features/ticket/controller.rs` | GraphQL Resolver | Query dan Mutation resolver yang mendelegasikan ke TicketService |

## Aliran Data

### Siklus Hidup Tiket Lengkap

```mermaid
graph TD
    A[Client isi form] --> B[createTicket mutation]
    B --> C{Prioritas diberikan?}
    C -- Tidak --> D[Auto-cluster: compute_priority]
    C -- Ya --> E[Gunakan prioritas yang diberikan]
    D --> F[Tiket disimpan ke DB]
    E --> F
    F --> G{Ada lampiran?}
    G -- Tidak --> H[Return tiket]
    G -- Ya --> I[Upload setiap file ke ImageKit]
    I --> J{Upload sukses?}
    J -- Ya --> K[createAsset per file]
    K --> L[syncTicketAttachments dengan semua UUID]
    L --> H
    J -- Tidak --> M[Tampilkan error alert + retry upload gagal]
    M --> N[Lampirkan file yang sukses saja]
    N --> H
```

### Membuat Tiket (Langkah 1)

```mermaid
sequenceDiagram
    participant Client
    participant Controller
    participant Service
    participant Cluster as Priority Clustering
    participant DB as PostgreSQL

    Client->>Controller: createTicket(input)
    Controller->>Service: create(pool, input)
    alt Prioritas tidak diberikan
        Service->>Cluster: compute_priority(title, description)
        Cluster-->>Service: TicketPriority (Low/Medium/High/Critical)
    end
    Service->>DB: INSERT INTO tickets
    DB-->>Service: Record Ticket (id dikembalikan)
    Service-->>Controller: Ticket
    Controller-->>Client: Ticket { id, title, status, priority }
```

### Melampirkan File (Langkah 2 — Setelah Tiket Dibuat)

```mermaid
sequenceDiagram
    participant Client
    participant IK as ImageKit CDN
    participant GQL as GraphQL API
    participant DB as PostgreSQL

    Note over Client: Tiket sudah dibuat, sekarang melampirkan file
    loop Untuk setiap file
        Client->>GQL: query uploadAuth
        GQL-->>Client: { token, signature, expire, publicKey }
        Client->>IK: Upload file langsung
        alt Upload sukses
            IK-->>Client: { fileId, url, name, filePath }
            Client->>GQL: mutation createAsset(name, filePath, fileSize, mimeType)
            GQL->>DB: INSERT INTO assets
            DB-->>GQL: Asset { id: UUID }
            GQL-->>Client: UUID Asset tersimpan
        else Upload gagal
            IK-->>Client: Respons error
            Note over Client: Tampilkan error alert, tandai file sebagai gagal
        end
    end
    Client->>GQL: mutation syncTicketAttachments(ticketId, [uuid1, uuid2, ...])
    GQL->>DB: UPDATE tickets SET attachment_asset_ids = UUID[]
    DB-->>GQL: Tiket terupdate
    GQL-->>Client: Ticket { attachments { id, name, filePath, mimeType } }
```

### Penanganan Error

Jika ada upload lampiran yang gagal:
1. **Tiket sudah tersimpan** — user tidak kehilangan laporan mereka
2. **File yang gagal** ditandai dengan error alert ke user
3. **File yang sukses** tetap dilampirkan via `syncTicketAttachments`
4. User bisa **retry** upload yang gagal nanti dari halaman detail tiket

## Algoritma Priority Clustering

Fungsi `compute_priority` menggunakan skoring berbasis kata kunci untuk menetapkan prioritas otomatis:

| Bobot Kata Kunci | Kata Kunci |
|-----------------|------------|
| **Critical (+3 masing-masing)** | emergency, critical, down, crash, security, data loss, outage, hacked |
| **High (+1 masing-masing)** | urgent, important, slow, broken, fail, error, bug, timeout, blocked |

**Pemetaan Skor → Prioritas:**

| Skor | Prioritas |
|------|-----------|
| ≥5 | Critical |
| 3–4 | High |
| 1–2 | Medium |
| 0 | Low |

Jika `priority` diberikan secara eksplisit di input, algoritma clustering dilewati.

## Trait HasAttachments

Mencerminkan pola `Contactable` dari modul contact. Entitas apa pun dapat mengimplementasikan `HasAttachments` untuk mendapatkan manajemen lampiran standar:

- `attachment_ids()` — ambil daftar UUID aset saat ini
- `set_attachment_ids(ids)` — ganti semua lampiran
- `add_attachment(id)` — tambah satu aset (deduplikasi)
- `remove_attachment(id)` — hapus satu aset

Field GraphQL `attachments` me-resolve record aset lengkap dari tabel `assets`.

## Kemampuan Utama

- **Prioritas Otomatis**: Clustering berbasis kata kunci otomatis menetapkan Low/Medium/High/Critical.
- **Lampiran Aset**: Menggunakan kolom `UUID[]` yang mereferensikan record aset — tanpa URL file langsung.
- **Pemfilteran & Pencarian**: Filter status, prioritas, pencarian judul, dan pembuat.
- **Pengurutan**: Pengurutan multi-kolom (misalnya `-created_at` untuk terbaru).
- **Paginasi**: Paginasi skip/limit dengan metadata jumlah total.


## Diagram Alur Sistem

# Alur Lampiran Tiket

Panduan lengkap untuk membuat tiket dan melampirkan file melalui GraphQL API.

## Gambaran Alur

```mermaid
graph TD
    A[User isi form tiket] --> B[createTicket mutation]
    B --> C{Prioritas diberikan?}
    C -- Tidak --> D[Auto-cluster prioritas]
    C -- Ya --> E[Gunakan prioritas yang diberikan]
    D --> F[Tiket disimpan ke DB]
    E --> F
    F --> G{Ada lampiran?}
    G -- Tidak --> H[Selesai]
    G -- Ya --> I[Untuk setiap file: uploadFile mutation]
    I --> J{Semua upload sukses?}
    J -- Ya --> K[Kumpulkan semua UUID asset]
    K --> L[syncTicketAttachments]
    L --> H
    J -- Ada yang gagal --> M[Tampilkan error alert untuk file gagal]
    M --> N[Lampirkan file sukses saja]
    N --> H
```

## Urutan Langkah-demi-Langkah

```mermaid
sequenceDiagram
    participant Client as Frontend
    participant GQL as GraphQL API
    participant IK as ImageKit CDN
    participant DB as PostgreSQL

    Note over Client,DB: Langkah 1: Buat Tiket
    Client->>GQL: createTicket(title, description)
    GQL->>DB: INSERT INTO tickets
    DB-->>GQL: Ticket { id }
    GQL-->>Client: ticketId tersimpan

    Note over Client,IK: Langkah 2: Upload Setiap File (via GraphQL)
    loop Untuk setiap file
        Client->>GQL: uploadFile(fileBase64, fileName, mimeType)
        GQL->>GQL: Decode base64
        GQL->>IK: POST ke ImageKit (server-side)
        alt Upload sukses
            IK-->>GQL: { filePath }
            GQL->>DB: INSERT INTO assets
            DB-->>GQL: Asset { id: UUID }
            GQL-->>Client: UUID Asset
        else Upload gagal
            GQL-->>Client: Error
            Note over Client: Track file yang gagal
        end
    end

    Note over Client,DB: Langkah 3: Sinkron Lampiran
    Client->>GQL: syncTicketAttachments(ticketId, [uuid1, uuid2, ...])
    GQL->>DB: UPDATE tickets SET attachment_asset_ids
    DB-->>GQL: Tiket terupdate
    GQL-->>Client: Ticket { attachments { ... } }
```

## Upload Langsung via GraphQL (Tanpa SDK ImageKit di Client)

Mutation `uploadFile` menangani semuanya di server-side:

1. Client encode file ke base64
2. Kirim base64 ke mutation GraphQL
3. Backend upload ke ImageKit
4. Backend buat record asset
5. Return Asset dengan UUID

```mermaid
graph LR
    A[Client] -->|file base64| B[uploadFile mutation]
    B -->|decode| C[reqwest POST ke ImageKit]
    C -->|filePath| D[INSERT INTO assets]
    D -->|UUID| E[Return Asset]
```

## Penanganan Error

```mermaid
graph TD
    A[Upload 3 file] --> B{File 1}
    B -- Sukses --> C[UUID 1 terkumpul]
    B -- Gagal --> D[Error alert: file1.png]
    E{File 2} --> F[UUID 2 terkumpul]
    G{File 3} --> H[Error alert: file3.png]
    C --> I[syncTicketAttachments dengan UUID1, UUID2]
    F --> I
    D --> J[User bisa retry nanti dari detail tiket]
    H --> J
```

| Skenario | Perilaku |
|----------|----------|
| Semua file sukses | Semua dilampirkan, tanpa alert |
| Sebagian file gagal | Yang sukses dilampirkan, error alert menampilkan nama file yang gagal |
| Semua file gagal | Tiket tetap tersimpan, error alert semua file, retry dari halaman detail |
| Tidak ada lampiran | Tiket dibuat, skip langkah upload |
