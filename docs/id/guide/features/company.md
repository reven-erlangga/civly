# Fitur Company


Fitur Company mengelola profil organisasi perusahaan dengan perlindungan privasi kontak secara otomatis. Fitur ini mengikuti **arsitektur NestJS-style** dengan pemisahan tanggung jawab yang jelas, serta menggunakan pemetaan trait Contact yang reusable.

## Arsitektur

```mermaid
graph LR
    subgraph Controller
        A[CompanyQuery] --> B[CompanyService]
        C[CompanyMutation] --> B
    end
    subgraph Service
        B --> D[(PostgreSQL)]
        B --> E[(Redis Cache)]
        B --> F[ContactService]
    end
    subgraph Sistem Kontak
        F --> G[CensorService]
        G --> H[Tabel Contacts]
    end
```

## Struktur Modul

| File/Direktori | Peran | Deskripsi |
|------|-------|-----------|
| `src/features/company/` | Modul Company | Berisi DTO, Service, dan Controller untuk manajemen Company |
| `src/features/contact/` | Modul Contact | Layanan manajemen kontak yang reusable, DTO, dan CensorService |

## Alur Data

### Membuat Company

```mermaid
sequenceDiagram
    participant Client
    participant Controller
    participant Service
    participant ContactService as ContactService
    participant DB as PostgreSQL
    participant Redis
    participant Censor as CensorService

    Client->>Controller: createCompany(input)
    Controller->>Service: create(pool, redis, key, input)
    Service->>Redis: Cek kunci idempotency
    alt Kunci ada
        Redis-->>Service: Return Company dari cache
    else Kunci tidak ditemukan
        Service->>ContactService: sync_all(input)
        ContactService->>Censor: Sensor nilai email, phone, fax
        Censor-->>ContactService: Nilai tersensor
        ContactService->>DB: INSERT INTO contacts
        ContactService-->>Service: Kembalikan UUID kontak email, phone, fax
        Service->>DB: INSERT INTO companies dengan FK kontak
        Service->>Redis: Cache hasil (TTL: 24 jam)
        Service->>Redis: Log aksi
    end
    Service-->>Controller: Company
    Controller-->>Client: Company (respons GraphQL)
```

## Kemampuan Utama

- **Autentikasi Diperlukan**: Semua query dan mutation company memerlukan JWT access token yang valid. Kirim header `Authorization: Bearer <token>` dan `X-PC-Fingerprint`.
- **Pemetaan Trait Kontak**: Trait `Contactable` yang reusable pada `ContactService` menangani pemrosesan data kontak secara otomatis. Entitas apa pun dapat mengimplementasikan trait ini untuk membuat dan menautkan UUID kontak secara otomatis.
- **Privasi & Penyensoran**: Rekaman kontak sensitif secara transparan di-mask (disensor) di dalam database:
    - Email: `test@gmail.com` → `t***@gmail.com`
    - Phone: `+62812345678` → `6281****5678`
- **Idempotency**: Mendukung perlindungan kirim ganda menggunakan kunci cache Redis via header `X-Idempotency-Key`.
- **Update Parsial**: Mutation `updateCompany` hanya menimpa field yang diberikan; field lainnya tetap dipertahankan.

## Contoh Cepat

### Membuat Company

```graphql
mutation {
  createCompany(companyData: {
    name: "PT Nusantara Digital"
    code: "NSD"
    email: "info@nusantara.co.id"
    phone: "+6221-555-0123"
    website: "https://nusantara.co.id"
    fullAddress: "Jl. Sudirman No. 1, Jakarta"
  }) {
    id
    name
    code
    email {
      id
      censored
      type
    }
    createdAt
  }
}
```

### Query Semua Company

```graphql
query {
  companies {
    id
    name
    code
    email {
      censored
      type
    }
    phone {
      censored
      type
    }
    fax {
      censored
      type
    }
    website
  }
}
```
