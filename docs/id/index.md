---
# https://vitepress.dev/reference/default-theme-home-page
layout: home

hero:
  name: "Civly"
  text: "Manajemen Aset"
  tagline: "Aplikasi desktop offline-first untuk perusahaan, pengadaan, dokumen, dan backup"
  actions:
    - theme: brand
      text: Arsitektur
      link: /id/developer/
    - theme: alt
      text: Mulai
      link: /id/guide/getting-started

features:
  - title: Manajemen Perusahaan & Aset
    details: Data perusahaan dengan lokasi, kontak, dan identifier, tersimpan lokal lebih dulu dan disinkronkan saat server dikonfigurasi.
  - title: Pengadaan & Dokumen
    details: Siklus pengadaan dengan dokumen, milestone, aset, dan officer, plus upload drag-and-drop dan pratinjau dokumen.
  - title: Ruang Dokumen
    details: Area dokumen berbasis folder dengan pratinjau PDF, gambar, Excel, dan teks, komentar, highlight, serta kunci per berkas.
  - title: Sinkronisasi Offline-First
    details: Semua fitur berjalan lokal. Sinkronisasi online adalah satu-satunya keuntungan langganan; aplikasi tidak pernah terblokir karena server.
  - title: Backup & Restore
    details: Snapshot lokal yang bisa dijalankan dan dipulihkan dari Preferensi, tanpa memerlukan backend.
  - title: Desktop-Native
    details: Dibangun dengan Tauri 2 + Svelte 5 + TailwindCSS 4, dilengkapi auto-update, menu native, dan deep link.
---

## Tech Stack

| Layer | Teknologi |
|-------|-----------|
| **Backend** | Rust + Rocket + async-graphql |
| **Database** | PostgreSQL (SeaORM + sqlx) |
| **Cache** | Redis (caching, idempotency) |
| **Document Store** | MongoDB (metadata dokumen & teks hasil ekstraksi) |
| **Desktop** | Tauri 2 + Svelte 5 + TailwindCSS 4 |

## Tautan Cepat

- [Panduan Pengguna](/id/guide/) — ikhtisar aplikasi dan fitur
- [Arsitektur](/id/developer/) — tech stack dan struktur proyek
- [Persiapan Dev](/id/developer/setup) — Docker, environment, menjalankan proyek
- [Referensi](/id/reference/) — spesifikasi API fitur backend
