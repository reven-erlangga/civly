# Event API Reference

# Tipe Event

## `Event`

Tipe record event utama yang disimpan di PostgreSQL.

| Field | Tipe | Deskripsi |
|-------|------|-----------|
| `id` | `UUID` | Identifier event unik |
| `title` | `String` | Judul event |
| `description` | `String` (nullable) | Deskripsi event (opsional) |
| `eventDate` | `DateTime` | Tanggal dan waktu event (UTC) |
| `createdAt` | `DateTime` (nullable) | Kapan event dibuat |

### Contoh Respons

```json
{
  "id": "e0000000-0000-0000-0000-000000000001",
  "title": "Deadline Procurement Q2",
  "description": "Deadline final submission procurement Q2",
  "eventDate": "2026-06-30T23:59:59Z",
  "createdAt": "2026-06-01T10:00:00Z"
}
```

## `CreateEventInput`

Tipe input untuk membuat event baru.

| Field | Tipe | Wajib | Deskripsi |
|-------|------|-------|-----------|
| `title` | `String` | Ya | Judul event |
| `description` | `String` | Tidak | Deskripsi event (opsional) |
| `eventDate` | `DateTime` | Ya | Tanggal dan waktu event (UTC) |

### Contoh Input

```json
{
  "title": "Rapat Direksi",
  "description": "Rapat review kuartalan",
  "eventDate": "2026-07-15T09:00:00Z"
}
```


# Query Event

## `events`

Menampilkan daftar event dengan filter **bulan** dan **tahun** opsional. Hasil diurutkan berdasarkan `eventDate` ascending.

### Argumen

| Argumen | Tipe | Wajib | Deskripsi |
|---------|------|-------|-----------|
| `month` | `Int` | Tidak | Filter berdasarkan bulan (1–12) |
| `year` | `Int` | Tidak | Filter berdasarkan tahun (mis. 2026) |

> Kedua parameter opsional. Tidak mengisi keduanya mengembalikan semua event.

### Permintaan — Semua Event

```graphql
query DaftarSemuaEvent {
  events {
    id
    title
    description
    eventDate
    createdAt
  }
}
```

### Permintaan — Filter per Bulan

```graphql
query EventBulanJuni {
  events(month: 6) {
    id
    title
    description
    eventDate
  }
}
```

### Permintaan — Filter per Bulan dan Tahun

```graphql
query EventJuniTahun2026 {
  events(month: 6, year: 2026) {
    id
    title
    description
    eventDate
  }
}
```

### Permintaan — Filter per Tahun Saja

```graphql
query EventTahun2026 {
  events(year: 2026) {
    id
    title
    description
    eventDate
  }
}
```

### Respons

```json
{
  "data": {
    "events": [
      {
        "id": "e0000000-0000-0000-0000-000000000001",
        "title": "Deadline Procurement Q2",
        "description": "Deadline final submission procurement Q2",
        "eventDate": "2026-06-30T23:59:59Z"
      },
      {
        "id": "e0000000-0000-0000-0000-000000000002",
        "title": "Rapat Direksi",
        "description": "Rapat review kuartalan",
        "eventDate": "2026-06-15T09:00:00Z"
      }
    ]
  }
}
```

---

## `eventsByIds`

Mengambil event spesifik berdasarkan daftar UUID. Diurutkan berdasarkan `eventDate` ascending.

### Argumen

| Argumen | Tipe | Wajib | Deskripsi |
|---------|------|-------|-----------|
| `ids` | `[UUID!]` | Ya | Daftar UUID event yang ingin diambil |

### Permintaan

```graphql
query EventDariIds {
  eventsByIds(ids: [
    "e0000000-0000-0000-0000-000000000001",
    "e0000000-0000-0000-0000-000000000002"
  ]) {
    id
    title
    description
    eventDate
    createdAt
  }
}
```

### Respons

```json
{
  "data": {
    "eventsByIds": [
      {
        "id": "e0000000-0000-0000-0000-000000000001",
        "title": "Deadline Procurement Q2",
        "description": "Deadline final submission procurement Q2",
        "eventDate": "2026-06-30T23:59:59Z",
        "createdAt": "2026-06-01T10:00:00Z"
      }
    ]
  }
}
```

### Contoh JavaScript

```javascript
// Daftar event untuk Juni 2026
const res = await fetch('/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: `query { events(month: 6, year: 2026) { id title eventDate } }`
  })
});
const { data } = await res.json();
console.log('Event di Juni 2026:', data.events);

// Daftar semua event (tanpa filter)
const allRes = await fetch('/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: `query { events { id title description eventDate } }`
  })
});
const allData = await allRes.json();
console.log('Semua event:', allData.events);
```


# Mutasi Event

## `createEvent`

Membuat record event baru.

### Argumen

| Field | Tipe | Wajib | Deskripsi |
|-------|------|-------|-----------|
| `input.title` | `String` | Ya | Judul event |
| `input.description` | `String` | Tidak | Deskripsi opsional |
| `input.eventDate` | `DateTime` | Ya | Tanggal dan waktu event (UTC) |

### Permintaan

```graphql
mutation BuatEvent {
  createEvent(input: {
    title: "Rapat Direksi",
    description: "Rapat review kuartalan dengan stakeholder",
    eventDate: "2026-07-15T09:00:00Z"
  }) {
    id
    title
    description
    eventDate
    createdAt
  }
}
```

### Respons

```json
{
  "data": {
    "createEvent": {
      "id": "e0000000-0000-0000-0000-000000000003",
      "title": "Rapat Direksi",
      "description": "Rapat review kuartalan dengan stakeholder",
      "eventDate": "2026-07-15T09:00:00Z",
      "createdAt": "2026-06-14T12:00:00Z"
    }
  }
}
```

### Kasus Error

| Error | Penyebab |
|-------|----------|
| Database error | Koneksi PostgreSQL atau pelanggaran constraint |

---

## Contoh Alur Lengkap

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant DB

    Note over Client,DB: Step 1 — Buat Event
    Client->>API: mutation { createEvent(title, eventDate) }
    API->>DB: INSERT INTO events
    DB-->>API: Record event
    API-->>Client: Event { id, title, eventDate }

    Note over Client,DB: Step 2 — Daftar Event per Bulan
    Client->>API: query { events(month: 7, year: 2026) }
    API->>DB: SELECT ... WHERE month=7 AND year=2026
    DB-->>API: Baris event
    API-->>Client: events[]
```

### Contoh JavaScript

```javascript
// Step 1: Buat event
const createRes = await fetch('/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: `mutation {
      createEvent(input: {
        title: "Rapat Direksi",
        description: "Review kuartalan",
        eventDate: "2026-07-15T09:00:00Z"
      }) {
        id title eventDate
      }
    }`
  })
});
const { data } = await createRes.json();
console.log('Event dibuat:', data.createEvent);

// Step 2: Daftar event untuk Juli 2026
const listRes = await fetch('/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: `query { events(month: 7, year: 2026) { id title eventDate } }`
  })
});
const listData = await listRes.json();
console.log('Event di Juli 2026:', listData.data.events);
```


