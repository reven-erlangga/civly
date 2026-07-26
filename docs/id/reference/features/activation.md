# Activation API Reference

# Tipe & Skema Aktivasi

Tipe GraphQL dan skema database untuk fitur Aktivasi & Lisensi.

## Tier
Enum untuk merepresentasikan tier langganan aplikasi.
- `BASIC`
- `SUBSCRIPTION`

## LicenseKey
Objek GraphQL yang merepresentasikan kunci lisensi:
- `id`: `UUID!`
- `code`: `String!`
- `status`: `String!`
- `pcName`: `String`
- `licenseeName`: `String`
- `notes`: `String`
- `deviceFingerprint`: `String`
- `firstSeenAt`: `DateTime`
- `lastSeenAt`: `DateTime`
- `lastIp`: `String`
- `lastAppVersion`: `String`
- `issuedAt`: `DateTime`
- `expiresAt`: `DateTime`
- `lastUsedAt`: `DateTime`
- `createdAt`: `DateTime!`
- `updatedAt`: `DateTime!`
- `deletedAt`: `DateTime`

## Skema Database

### license_keys
Menyimpan kunci lisensi yang dihasilkan/diaktifkan.
- `id`: `UUID` (Primary Key)
- `code`: `VARCHAR(255)` (Unique)
- `status`: `VARCHAR(50)`
- `pc_name`: `VARCHAR(255)`
- `licensee_name`: `VARCHAR(255)`
- `notes`: `TEXT`
- `device_fingerprint`: `VARCHAR(255)`
- `first_seen_at`: `TIMESTAMPTZ`
- `last_seen_at`: `TIMESTAMPTZ`
- `last_ip`: `VARCHAR(45)`
- `last_app_version`: `VARCHAR(50)`
- `issued_at`: `TIMESTAMPTZ`
- `expires_at`: `TIMESTAMPTZ`
- `last_used_at`: `TIMESTAMPTZ`
- `created_at`: `TIMESTAMPTZ`
- `updated_at`: `TIMESTAMPTZ`
- `deleted_at`: `TIMESTAMPTZ`

### registered_pcs
Menghubungkan fingerprint perangkat client ke langganan aktif.
- `id`: `UUID` (Primary Key)
- `license_key_id`: `UUID` (Foreign Key referencing `license_keys.id`)
- `device_fingerprint`: `VARCHAR(255)` (Unique)
- `pc_name`: `VARCHAR(255)`
- `last_seen_at`: `TIMESTAMPTZ`
- `created_at`: `TIMESTAMPTZ`


# Query Aktivasi

Query GraphQL yang berkaitan dengan lisensi dan aktivasi.

## licenseKeys
Mendapatkan daftar seluruh kunci lisensi yang telah dihasilkan.

```graphql
query {
  licenseKeys {
    id
    code
    status
    pcName
    licenseeName
    notes
    deviceFingerprint
    firstSeenAt
    lastSeenAt
    lastIp
    lastAppVersion
    issuedAt
    expiresAt
    lastUsedAt
    createdAt
  }
}
```

## licenseDetail
Mendapatkan detail dari satu kunci lisensi berdasarkan ID-nya.

```graphql
query {
  licenseDetail(id: "00000000-0000-0000-0000-000000000001") {
    id
    code
    status
    pcName
    licenseeName
    deviceFingerprint
    expiresAt
  }
}
```


# Mutasi Aktivasi

Mutasi GraphQL untuk aktivasi lisensi dari sisi client serta pemeriksaan heartbeat berkala.

> [!NOTE]
> Mutasi administratif seperti pembuatan, pencabutan (revoke), atau pelepasan (unbind) kunci lisensi telah dipindahkan ke REST API untuk integrasi dengan sistem manajemen client. Lihat bagian dokumentasi REST API.

## activateLicense
Menghubungkan fingerprint PC client ke kunci lisensi yang diberikan. Pemanggilan pertama akan mengunci fingerprint tersebut ke kunci lisensi secara permanen.

> [!IMPORTANT]
> `deviceFingerprint` dan `appVersion` sudah tidak dikirim sebagai **argumen GraphQL**.
> Keduanya diekstrak **secara otomatis oleh backend** dari header HTTP:
> - **Device fingerprint**: dibangun dari `X-Machine-UUID`, `X-Motherboard-UUID`, `X-CPU-ID`, `X-System-UUID`, `X-Disk-Serial`, `X-MAC-Address`
> - **App version**: dari header `X-App-Version`
> - **IP Klien**: dari header `X-IP` (fallback ke alamat TCP socket asli)

```graphql
mutation {
  activateLicense(
    code: "A1B2C3D4E5F6G7H8"
  ) {
    status
    errorCode
    license {
      id
      code
      status
      deviceFingerprint
      firstSeenAt
    }
  }
}
```

## heartbeatLicense
Memeriksa apakah lisensi masih valid. Harus dikirim secara berkala oleh aplikasi desktop client. Gagal jika lisensi kadaluarsa, dicabut (revoked), atau jika fingerprint perangkat berubah.

```graphql
mutation {
  heartbeatLicense(
    code: "A1B2C3D4E5F6G7H8"
  ) {
    status
    errorCode
  }
}
```


# Dokumentasi REST API

Tindakan administratif untuk pengelolaan lisensi (membuat key, mencabut key, dan melepas binding perangkat) diekspos melalui endpoint REST yang aman untuk diintegrasikan dengan sistem pihak ketiga seperti Website Client Management.

---

## Autentikasi

Semua endpoint REST memerlukan autentikasi menggunakan Pre-Shared Key (token statis) yang dikonfigurasi melalui variabel lingkungan `CLIENT_MANAGEMENT_API_KEY`.

Kunci tersebut harus dikirimkan lewat header HTTP `X-Api-Key`:
- `X-Api-Key: <kunci_api_anda>`

Jika header tersebut tidak disertakan atau salah, server akan mengembalikan respon `401 Unauthorized`.

---

## Endpoint

### 1. Membuat Kunci Lisensi Baru (Generate)

Membuat kunci serial/aktivasi unik yang baru.

- **Metode**: `POST`
- **Rute**: `/api/activation/license`
- **Header**:
  - `X-Api-Key: <kunci_api>`
  - `Content-Type: application/json`
- **Parameter Body Request**:
  - `pc_name` (String, Opsional): Nama komputer/PC target.
  - `licensee_name` (String, Opsional): Nama pemegang lisensi (client).
  - `notes` (String, Opsional): Catatan atau keterangan tambahan.
  - `expires_at` (String, Opsional): Tanggal kadaluarsa dalam format RFC3339 (contoh: `2027-12-31T23:59:59Z`).

#### Contoh Request (cURL)
```bash
curl -X POST http://localhost:8080/api/activation/license \
  -H "Content-Type: application/json" \
  -H "X-Api-Key: secret_client_key" \
  -d '{"pc_name": "PC-Kantor-01", "licensee_name": "Budi Santoso"}'
```

#### Contoh Respon (JSON)
```json
{
  "success": true,
  "data": {
    "id": "9ddf1702-7930-484a-aad9-027d34a7a5ad",
    "code": "121A8D10976E1234",
    "status": "active",
    "pc_name": "PC-Kantor-01",
    "licensee_name": "Budi Santoso",
    "notes": null,
    "device_fingerprint": null,
    "first_seen_at": null,
    "last_seen_at": null,
    "last_ip": null,
    "last_app_version": null,
    "issued_at": null,
    "expires_at": null,
    "last_used_at": null,
    "created_at": "2026-06-20T16:42:54.524079Z",
    "updated_at": "2026-06-20T16:42:54.524079Z",
    "deleted_at": null
  },
  "error": null
}
```

---

### 2. Mencabut Kunci Lisensi (Revoke)

Mencabut lisensi sehingga tidak dapat digunakan lagi untuk aktivasi client dan pemeriksaan heartbeat.

- **Metode**: `POST`
- **Rute**: `/api/activation/license/<id>/revoke`
- **Header**:
  - `X-Api-Key: <kunci_api>`

#### Contoh Request (cURL)
```bash
curl -X POST http://localhost:8080/api/activation/license/9ddf1702-7930-484a-aad9-027d34a7a5ad/revoke \
  -H "X-Api-Key: secret_client_key"
```

#### Contoh Respon (JSON)
```json
{
  "success": true,
  "data": {
    "id": "9ddf1702-7930-484a-aad9-027d34a7a5ad",
    "code": "121A8D10976E1234",
    "status": "revoked",
    "pc_name": "PC-Kantor-01",
    "licensee_name": "Budi Santoso",
    "notes": null,
    "device_fingerprint": null,
    "first_seen_at": null,
    "last_seen_at": null,
    "last_ip": null,
    "last_app_version": null,
    "issued_at": null,
    "expires_at": null,
    "last_used_at": null,
    "created_at": "2026-06-20T16:42:54.524079Z",
    "updated_at": "2026-06-20T16:42:59.815053Z",
    "deleted_at": null
  },
  "error": null
}
```

---

### 3. Melepas Perangkat Terikat (Unbind)

Melepaskan fingerprint perangkat komputer yang terikat dari kunci lisensi, sehingga lisensi dapat digunakan/diaktifkan kembali di perangkat PC lainnya.

- **Metode**: `POST`
- **Rute**: `/api/activation/license/<id>/unbind`
- **Header**:
  - `X-Api-Key: <kunci_api>`

#### Contoh Request (cURL)
```bash
curl -X POST http://localhost:8080/api/activation/license/9ddf1702-7930-484a-aad9-027d34a7a5ad/unbind \
  -H "X-Api-Key: secret_client_key"
```

#### Contoh Respon (JSON)
```json
{
  "success": true,
  "data": {
    "id": "9ddf1702-7930-484a-aad9-027d34a7a5ad",
    "code": "121A8D10976E1234",
    "status": "active",
    "pc_name": "PC-Kantor-01",
    "licensee_name": "Budi Santoso",
    "notes": null,
    "device_fingerprint": null,
    "first_seen_at": null,
    "last_seen_at": null,
    "last_ip": null,
    "last_app_version": null,
    "issued_at": null,
    "expires_at": null,
    "last_used_at": null,
    "created_at": "2026-06-20T16:42:54.524079Z",
    "updated_at": "2026-06-20T16:42:57.387073Z",
    "deleted_at": null
  },
  "error": null
}
```


