# Struktur Folder Tiket

Modul Tiket diorganisasikan dalam folder modular pada backend Rust (`src/features/ticket/`).

```
src/features/ticket/
├── mod.rs          # Deklarasi modul dan ekspos resolver utama
├── types.rs        # DTO, struct input, enum, trait HasAttachments, dan model
├── service.rs      # Operasi CRUD, penanganan database sqlx, dan auto-priority
└── controller.rs   # Resolver GraphQL Query dan Mutation
```

### Penjelasan File
- **`mod.rs`**: Pintu gerbang utama yang menyatukan komponen submodul.
- **`types.rs`**: Deklarasi model data pemetaan row PostgreSQL dan tipe masukan GraphQL.
- **`service.rs`**: Logika bisnis utama penanganan database dan klaster kata kunci.
- **`controller.rs`**: Pemetaan resolver GraphQL untuk melayani permintaan dari client.
