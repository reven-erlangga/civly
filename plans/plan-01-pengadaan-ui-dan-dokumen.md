# Plan 01 — Perbaikan UI Pengadaan, Dokumen, Activity Log & Localization

## Goal

Membenahi 7 masalah pengalaman pengguna di desktop app (Svelte 5 / Tauri):

1. Tombol kanan-klik (properties / ubah atribut / audit log / hapus) pada detail pengadaan tidak berfungsi.
2. Ikon tombol tidak konsisten — sebagian pakai ikon search, sebagian pakai tulisan "+".
3. Buat komponen **date picker** sendiri dengan popup menu untuk memilih tanggal (bukan `<input type="date">` bawaan).
4. Halaman **dokumen** jadi seperti file explorer: lihat semua dokumen dari semua pengadaan, dikelompokkan per folder pengadaan.
5. Konsistensi tampilan list — list pengadaan vs list perusahaan beda.
6. **Log aktivitas** sering kosong padahal ada aktivitas.
7. Tambah **language selector** di kanan atas + pastikan semua teks & pesan error punya localization (id/en).

## Files to Change

| Area | File |
|---|---|
| Detail pengadaan (konteks menu) | `desktop/src/features/management/procurement/pages/ProcurementDetail.svelte` |
| List pengadaan | `desktop/src/features/management/procurement/pages/ProcurementList.svelte` |
| List perusahaan (referensi konsistensi) | `desktop/src/features/management/company/pages/CompanyPage.svelte` |
| Date picker (baru) | `desktop/src/lib/components/molecules/DatePicker.svelte` |
| Dokumen file-explorer (baru) | `desktop/src/features/management/procurement/pages/ProcurementDocuments.svelte` (atau di dalam `/files`) |
| Dokumen service | `desktop/src/features/management/procurement/services/document.service.ts` |
| Activity log | `desktop/src/features/analytics/activity-log/` (store + service + graphql) |
| Language selector (baru) | `desktop/src/lib/components/atoms/LanguageSelector.svelte` |
| Navbar (tempat selector) | `desktop/src/lib/layouts/partials/Navbar.svelte` |
| i18n | `desktop/src/lib/utils/i18n.svelte.ts` (+ locales `id.json` / `en.json`) |
| Context menu (kenapa aksi tak jalan) | `desktop/src/features/core/context-menu/` |

## Flow

### 1. Perbaikan tombol konteks pada detail pengadaan

```mermaid
flowchart LR
    A[Right-click item] --> B[contextMenuState.show]
    B --> C[Menu tampil]
    C --> D{Action diklik}
    D -->|Properties| E[uiState.openProperties]
    D -->|Edit/Ubah Atribut| F[Bukak form modal]
    D -->|Audit Log| G[openTab activity log]
    D -->|Hapus| H[confirm + delete]
```

**Analisis awal:** `contextMenuState.show(e, item, actions)` sudah memanggil `e.preventDefault()` & `e.stopPropagation()`. Aksi gagal kemungkinan karena:
- handler `onclick` item menu tidak tertutup/ter-`stopPropagation` dengan benar, atau
- `uiState.openProperties` menerima bentuk objek yang salah untuk item pengadaan, atau
- menu konteks di-overlay oleh `inert`/`pointer-events` modal / `blockingOverlayActive`.

**Langkah:** telusuri render menu konteks (komponen ContextMenu) & verifikasi setiap `action()`. Pastikan aksi Properties/Edit/Audit/Hapus terhubung. Untuk pengadaan, "Ubah Atribut" → buka `ProcurementFormModal`; "Audit Log" → buka tab `/logs` atau panel aktivitas item; "Hapus" → konfirmasi + `deleteProcurement`.

### 2. Konsistensi ikon tombol

- Inventaris semua tombol aksi di toolbar (procurement, company, dan lainnya).
- Standarisasi: tombol "buat baru" memakai ikon `+` (lucide `Plus`) **bukan** teks "+", sedangkan field pencarian memakai ikon `Search`.
- Terapkan komponen ikon yang konsisten (mis. semua pakai `Button` + `DynamicIcon`/lucide).
- Pastikan `aria-label`/`title` diberi localization.

### 3. Date picker komponen sendiri

```mermaid
flowchart TB
    A[DatePicker.svelte] --> B[Input field read-only]
    B --> C{Klik}
    C --> D[Popup kalender]
    D --> E[Pilih bulan/tahun via arrow]
    D --> F[Pilih tanggal]
    F --> G[bind:value YYYY-MM-DD]
```

- Buat `DatePicker.svelte` di `molecules/` dengan props `value`, `onchange`, `placeholder`, `label`, `min`, `max`.
- Kalender manual: navigasi bulan/tahun, highlight hari ini, hari terpilih, weekday dimulai Senin, lokalisasi nama bulan/hari via i18n.
- Popup menutup saat klik luar / Escape.
- Ganti semua `<input type="date">` di form pengadaan (dan form lain bila murah) dengan `DatePicker` — **selesai**: ProcurementFormModal (deadline + startDate), MilestoneModal (targetDate), ProjectFormModal (deadline). Tidak tersisa `type="date"` di `src/features`.

### 4. Dokumen sebagai file explorer

```mermaid
flowchart LR
    A[/files] --> B[Sidebar: daftar folder pengadaan]
    B --> C[Pilih folder = pengadaan]
    C --> D{isActivated / serverUrl?}
    D -->|Ya| E[Isi: dokumen backend per pengadaan]
    D -->|Tidak| F[Isi: dokumen lokal (projectsState + docs_<id>)]
    E --> G[Buka/Unduh/Preview]
    F --> G
```

- `ProcurementDocuments.svelte` di route `/files`: tampilkan panel kiri daftar pengadaan (folder), panel kanan isi dokumen.
- Data: tarik semua pengadaan + dokumennya (`fetchDocuments` per id, atau satu query agregat).
- Saat pengadaan belum punya folder/dokumen → tampil folder tapi kosong ("Belum ada dokumen").
- **Offline fallback:** jika belum teraktivasi / backend tak ada, merge dokumen lokal dari `projectsState.projects[].files` + preference `docs_<procurementId>` (pola yang sama dipakai detail page), lalu dedup berdasarkan nama.
- Integrasi dengan FileUploader yang sudah ada untuk upload per folder.

### 5. Konsistensi list pengadaan vs perusahaan

- Bandingkan struktur `ProcurementList.svelte` (grid kartu) vs `CompanyPage.svelte` (tabel). Bikin keduanya pakai **pola yang sama** (tabel dengan kolom terstandar + FilterTab + pencarian + tombol aksi konsisten).
- Jika keputusan desain: perusahaan = tabel, pengadaan = tabel juga (user meminta "kan sama-sama list"). Siapkan komponen `DataTable` reuse (sudah ada di `organisms/DataTable.svelte`).

### 6. Activity log kosong

- Cek `activity-repository.service.ts`: endpoint & query GraphQL, apakah `serverUrl` / `isActivated` benar.
- Cek apakah store memanggil `loadActivities()` saat route `/logs` dibuka.
- Verifikasi backend `features/activity` mengembalikan data (idempotensi: apakah aktivitas benar-benar tercatat saat create/update offline-only).
- Fix: pastikan load dipanggil + data lokal (SQLite) ikut ditampilkan saat offline.

### 7. Language selector & full localization

```mermaid
flowchart LR
    A[LanguageSelector di Navbar kanan atas] --> B[setLanguage id|en]
    B --> C[localStorage pref_language]
    C --> D[i18n.svelte.ts reaktif]
    D --> E[Semua teks via t()]
```

- Buat `LanguageSelector.svelte` (dropdown globe) → letakkan di kanan atas Navbar (sebelum tombol notifikasi).
- Perluas `id.json` & `en.json` untuk: tombol konteks (Properties, Ubah Atribut, Audit Log, Hapus), pesan error, label date picker, dokumen file-explorer, empty-state, dsb.
- Audit: ganti semua string hardcoded UI & `catch (e)` message agar memakai `t()`.

## Risks

- **Mengubah layout/list**: sesuaikan dengan aturan AGENTS.md (jangan ubah UI tanpa diminta). Konsistensi list = permintaan eksplisit user, tapi pastikan tidak mengubah fungsi yang ada.
- **Context menu**: mengubah handling bisa merusak menu lain (ticket, event, task). Uji semua pemakai `contextMenuState`.
- **Date picker**: mengganti input date bisa mengubah perilaku aksesibilitas/keyboard. Pertahankan binding `YYYY-MM-DD`.
- **File explorer**: kueri agregat dokumen bisa berat; gunakan pagination/limit dan loading state.
- **Activity log**: bergantung pada backend & ketersediaan server; pastikan fallback lokal agar tidak "kosong" saat offline.
- **Localization**: menerjemahkan semua string adalah pekerjaan besar; kerjakan bertahap per fitur agar tidak setengah jadi (beberapa string masih hardcoded).

## Verifikasi

- `cd desktop && npx svelte-check` → 0 error.
- `pnpm test` → semua test yang terdampak lulus.
- `cd desktop/src-tauri && cargo check --all-targets` → bersih (bila ada perubahan Rust).
- Uji manual: kanan-klik item pengadaan → 4 aksi berfungsi; pilih tanggal via popup; `/files` menampilkan folder per pengadaan; switch bahasa id↔en mengubah semua label & pesan error; log aktivitas terisi.

## Koneksi Backend Saat Aktivasi

Semua fitur harus berfungsi **penuh** ketika lisensi sudah diaktivasi (Subscription tier), tidak hanya offline-first.

```mermaid
flowchart LR
    A[isActivated = true] --> B{Semua service}
    B --> C[serverUrl terisi]
    C --> D[GraphQL sync via Apollo]
    D --> E[create/update/delete terkirim]
    D --> F[read dari backend /procurement, /files, /logs]
    B --> G{isActivated = false}
    G --> H[Simpan lokal SQLite]
    H --> I[Queue sync]
    I --> J{Online + teraktivasi?}
    J -->|Ya| D
    J -->|Tidak| H
```

### Requirement Koneksi Backend

1. **serverUrl** diambil dari `uiState.serverUrl` (default `http://127.0.0.1:8080/graphql`) dan wajib dihormati oleh semua service baru (date picker tak menyentuh backend, tapi file-explorer, activity-log, dan aksi detail harus).
2. **Gate `isActivated`** — gunakan helper yang sama (lihat `desktop/src/lib/stores/ui/ui.svelte.ts`) agar:
   - Teraktivasi → panggil backend (GraphQL) + sinkronkan ke SQLite.
   - Belum aktivasi → simpan lokal saja + `enqueueAndSync`/`syncMutation` untuk di-proses saat online.
3. **Semua service memakai `formatGraphqlUrl` + `getDeviceHeaders()`** (dari `@shared/utils/sync.util`) agar header license/fingerprint terkirim ke backend.
4. **Idempotency key** (`Idempotency-Key` di `app/src/idempotency.rs`) — pastikan mutation create/update memakai ini agar retry tidak menduplikasi.
5. **Refresh token** — semua panggilan GraphQL harus menangani `TOKEN_EXPIRED` (lihat pola `syncMutation` di `queue.util.ts`) agar koneksi tidak putus.
6. **Error handling** — setiap `catch` service harus menerjemahkan error jaringan jadi pesan terlocalisasi dan tidak membiarkan state kosong.

### Requirement "Semua Function Berjalan"

- Setiap tombol di UI harus punya handler nyata — tidak ada tombol dekoratif.
- Setiap action di context-menu pengadaan (Properties / Ubah Atribut / Audit Log / Hapus) terhubung ke implementasi.
- Setiap fitur baru (date picker, file explorer, language selector) harus punya **state loading**, **empty-state**, dan **error-state** yang benar.
- Pastikan tidak ada regression: uji create → tampil di list → buka detail → edit → hapus, untuk kondisi aktivasi & non-aktivasi.

## Catatan Implementasi (urutan)

1. Context menu pengadaan (task 1) — karena paling mengganggu.
2. Konsistensi ikon (task 2).
3. Date picker (task 3) — lalu pakai di form pengadaan.
4. File explorer dokumen (task 4).
5. Konsistensi list (task 5).
6. Activity log (task 6).
7. Language selector + full localization (task 7, terakhir karena menyentuh banyak file).
8. **Verifikasi koneksi backend saat aktivasi + uji end-to-end semua function** (task 8, penutup — memastikan tidak ada yang terlewat).
