# Ikhtisar Developer Tiket

Modul Tiket mengimplementasikan sistem penanganan tiket bantuan di backend Rust. Dilengkapi dengan kueri terpaginasi, pengurutan kolom, pengelompokan prioritas berbasis kata kunci, dan penataan relasi file attachment.

## Fitur Sistem
- **Auto Priority Clustering**: Menganalisis deskripsi insiden saat runtime untuk menentukan tingkat Low, Medium, High, atau Critical.
- **Abstraksi HasAttachments**: Trait pemetaan attachment yang merujuk pada tabel `assets`.
- **GraphQL API**: Resolver yang dibangun di Rust menggunakan `async-graphql` dengan database PostgreSQL.
