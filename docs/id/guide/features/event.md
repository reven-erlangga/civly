# Fitur Event


Fitur Event mengelola katalog event global (mis. milestone procurement mendatang, deadline, rapat). Event bisa di-query dengan filter **bulan** dan **tahun** opsional untuk tampilan kalender.

## Arsitektur

```mermaid
graph LR
    subgraph Controller
        A[EventQuery] --> B[EventService]
        C[EventMutation] --> B
    end
    subgraph Service
        B --> D[(PostgreSQL)]
    end
    subgraph Konsumen
        E[Procurement] -.->|upcoming_event_ids| A
    end
```

## Struktur Modul

| File | Peran | Deskripsi |
|------|-------|-----------|
| `src/features/event/types.rs` | Tipe | Model `Event`, DTO `CreateEventInput` |
| `src/features/event/service.rs` | Logika Bisnis | Operasi CRUD, filter bulan/tahun, trait `Eventable` |
| `src/features/event/mod.rs` | GraphQL Resolver | `EventQuery` dan `EventMutation` yang mendelegasikan ke `EventService` |

## Aliran Data

### Daftar Event (dengan filter)

```mermaid
sequenceDiagram
    participant Client
    participant GQL as GraphQL API
    participant SVC as EventService
    participant DB as PostgreSQL

    Client->>GQL: query { events(month: 6, year: 2026) }
    GQL->>SVC: find_all(pool, Some(6), Some(2026))
    SVC->>DB: SELECT ... WHERE EXTRACT(MONTH)=6 AND EXTRACT(YEAR)=2026
    DB-->>SVC: Baris event
    SVC-->>GQL: Vec<Event>
    GQL-->>Client: events[]
```

### Buat Event

```mermaid
sequenceDiagram
    participant Client
    participant GQL as GraphQL API
    participant SVC as EventService
    participant DB as PostgreSQL

    Client->>GQL: mutation { createEvent(input: { title, eventDate }) }
    GQL->>SVC: create(pool, input)
    SVC->>DB: INSERT INTO events
    DB-->>SVC: Baris event
    SVC-->>GQL: Event
    GQL-->>Client: Event { id, title, eventDate }
```

## Integrasi dengan Procurement

Procurement mereferensikan event melalui `upcoming_event_ids` (array UUID). Ini memungkinkan record procurement melacak event mana yang upcoming dan relevan dengan timeline mereka.

## Kemampuan Utama

- **Daftar Kalender**: Query event berdasarkan `month` dan/atau `year` untuk tampilan kalender.
- **Ambil berdasarkan IDs**: Ambil event spesifik dari daftar UUID.
- **Buat Event**: Buat event baru dengan judul, deskripsi, dan tanggal.
- **Trait Eventable**: Trait untuk entitas lain agar bisa mengekspos event ID mereka.
