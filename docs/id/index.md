---
# https://vitepress.dev/reference/default-theme-home-page
layout: home

hero:
  name: "Civly"
  text: "Manajemen Aset"
  tagline: "Aplikasi desktop offline-first untuk perusahaan, pengadaan, dokumen, dan backup"
  actions:
    - theme: brand
      text: Panduan Pengguna
      link: /id/guide/
    - theme: alt
      text: Developer
      link: /id/developer/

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

## Lihat Civly beraksi

<video controls preload="metadata" playsinline style="width:100%;border-radius:12px;border:1px solid var(--vp-c-divider);background:#000">
  <source src="/assets/preview-app.mp4" type="video/mp4" />
  Browser Anda tidak bisa memutar video ini. <a href="/assets/preview-app.mp4">Unduh videonya</a>.
</video>

## Pilih panduan sesuai peran Anda

### Saya pengguna aplikasi

Panduan langkah demi langkah, tanpa istilah teknis.

- [Konsep dasar](/id/guide/konsep-dasar) — Perusahaan, Pengadaan, Dokumen, dan Event
- [Memulai](/id/guide/getting-started) — instalasi dan penggunaan pertama
- [Panduan fitur](/id/guide/) — dashboard, pengadaan, dokumen, kalender, backup, dan lainnya
- [FAQ](/id/guide/faq) — masalah umum dan solusinya

### Saya developer / integrator

Arsitektur, alur data, dan spesifikasi API.

- [Arsitektur](/id/developer/) — tech stack dan struktur proyek
- [Persiapan Dev](/id/developer/setup) — Docker, environment, menjalankan proyek
- [Panduan Testing](/id/developer/testing) — unit dan e2e
- [Internal teknis](/id/developer/features/security) — keamanan, upload, sinkronisasi, backup, trash, updater
- [Referensi API](/id/reference/) — spesifikasi GraphQL & REST per fitur
