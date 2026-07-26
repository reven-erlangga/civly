# Company API Reference

# Tipe & DTO Company

## Enum

### ContactType

Merepresentasikan jenis informasi kontak. Berada di modul `contact`.

```rust
enum ContactType {
    Email,
    Phone,
    Fax,
}
```

## Tipe Output

### Company

Entitas company utama yang dikembalikan dari query dan mutation.

| Field | Tipe | Deskripsi |
|-------|------|-----------|
| `id` | `UUID!` | Identifier unik |
| `code` | `String` | Kode company (mis. "NSD") |
| `name` | `String!` | Nama company |
| `fullAddress` | `String` | Alamat lengkap |
| `emailContactId` | `UUID` | Foreign key yang merujuk pada record kontak email |
| `phoneContactId` | `UUID` | Foreign key yang merujuk pada record kontak telepon |
| `faxContactId` | `UUID` | Foreign key yang merujuk pada record kontak fax |
| `email` | `Contact` | Resolusi detail Contact untuk email (dengan nilai tersensor) |
| `phone` | `Contact` | Resolusi detail Contact untuk telepon (dengan nilai tersensor) |
| `fax` | `Contact` | Resolusi detail Contact untuk fax (dengan nilai tersensor) |
| `website` | `String` | URL website (string biasa tidak terenkripsi) |
| `createdAt` | `DateTime` | Timestamp pembuatan record |
| `updatedAt` | `DateTime` | Timestamp update terakhir |

### Contact

Detail kontak dengan nilai tersensor. Berada di modul `contact`.

| Field | Tipe | Deskripsi |
|-------|------|-----------|
| `id` | `UUID!` | ID record kontak |
| `censored` | `String` | Nilai ter-mask (mis. `t***@gmail.com`) |
| `encrypted` | `String` | Nilai mentah terenkripsi (untuk penggunaan di masa depan) |
| `type` | `ContactType!` | Jenis kontak |
| `createdAt` | `DateTime` | Timestamp pembuatan record |

## Tipe Input (DTO)

### CreateCompanyInput

Input untuk membuat company baru.

```graphql
input CreateCompanyInput {
  code: String
  name: String!         # Wajib
  fullAddress: String
  email: String
  phone: String
  fax: String
  website: String
}
```

**Contoh:**
```graphql
mutation {
  createCompany(companyData: {
    name: "PT Nusantara Digital"
    code: "NSD"
    email: "info@nusantara.co.id"
    phone: "+6221-555-0123"
  }) {
    id
    name
  }
}
```

### UpdateCompanyInput

Input untuk mengupdate company yang ada. Semua field opsional — hanya field yang disediakan yang akan diupdate.

```graphql
input UpdateCompanyInput {
  code: String
  name: String
  fullAddress: String
  email: String
  phone: String
  fax: String
  website: String
}
```

**Contoh:**
```graphql
mutation {
  updateCompany(id: "uuid-disini", companyData: {
    phone: "+6221-999-8888"
    website: "https://situs-baru.co.id"
  }) {
    id
    name
    phone {
      censored
    }
    website
    updatedAt
  }
}
```


# Query Company

> **Autentikasi diperlukan**: Semua query memerlukan header `Authorization: Bearer <token>` dan `X-PC-Fingerprint`.

## companies

Mengambil semua company, diurutkan alfabetis berdasarkan nama.

**Query:**
```graphql
query {
  companies {
    id
    name
    code
    email {
      id
      censored
      type
    }
    phone {
      id
      censored
      type
    }
    fax {
      id
      censored
      type
    }
    website
    fullAddress
    createdAt
    updatedAt
  }
}
```

**Respons:**
```json
{
  "data": {
    "companies": [
      {
        "id": "a1b2c3d4-...",
        "name": "PT Nusantara Digital",
        "code": "NSD",
        "email": {
          "id": "b0000000-...",
          "censored": "i***@nusantara.co.id",
          "type": "EMAIL"
        },
        "phone": {
          "id": "b0000000-...",
          "censored": "6221****0123",
          "type": "PHONE"
        },
        "fax": null,
        "website": "https://nusantara.co.id",
        "fullAddress": "Jl. Sudirman No. 1, Jakarta",
        "createdAt": "2026-01-15T10:30:00Z",
        "updatedAt": null
      }
    ]
  }
}
```

---

## company

Mengambil satu company berdasarkan UUID.

**Argumen:**

| Argumen | Tipe | Wajib | Deskripsi |
|---------|------|-------|-----------|
| `id` | `UUID!` | ✅ | Identifier unik company |

**Query:**
```graphql
query {
  company(id: "a1b2c3d4-...") {
    id
    name
    code
    email {
      censored
    }
    phone {
      censored
    }
    website
    fullAddress
  }
}
```

**Error:** Mengembalikan `"Company not found"` jika UUID tidak cocok dengan record mana pun.


# Mutasi Fitur Perusahaan

> **Autentikasi diperlukan**: Semua mutation memerlukan header `Authorization: Bearer <token>` dan `X-PC-Fingerprint`.

## `createCompany`

Membuat profil organisasi perusahaan baru dan secara otomatis membuat/menautkan record kontak yang disensor via trait kontak yang reusable. Mendukung header `X-Idempotency-Key`.

### Permintaan (Request)
```graphql
mutation BuildCompany($data: CreateCompanyInput!) {
  createCompany(companyData: $data) {
    id
    name
    email {
      id
      censored
      type
    }
  }
}
```

### Variabel (Variables)
```json
{
  "data": {
    "code": "CIV-INC",
    "name": "Civly Incorporated",
    "email": "operations@civly.com",
    "phone": "+62812345678"
  }
}
```

---

## `updateCompany`

Mengubah profil perusahaan yang sudah ada. Record kontak terkait disinkronkan secara otomatis dan diperbarui di tempat atau dihapus.

### Permintaan (Request)
```graphql
mutation EditCompany($id: UUID!, $data: UpdateCompanyInput!) {
  updateCompany(id: $id, companyData: $data) {
    id
    name
    phone {
      censored
    }
  }
}
```

### Variabel (Variables)
```json
{
  "id": "e963eeab-9378-4395-88fb-97594957e8be",
  "data": {
    "name": "Civly Global Inc",
    "phone": "+1 (555) 902-1234"
  }
}
```


