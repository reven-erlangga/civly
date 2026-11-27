# PLAN — Single-Source Navigation + Page Chrome Cleanup

> **Status:** DRAFT — butuh konfirmasi sebelum coding (lihat §3).
> **Scope:** frontend desktop saja (`desktop/src`). Backend tidak disentuh.
> **Non-goal:** tidak menambah fitur, tidak mengubah UI yang tidak diminta, **tidak me-restore
> `/projects` / `/maintenance`** (fitur project memang sudah dihapus — lihat
> `desktop/tests/e2e/core/navigation.spec.ts:37`).

---

## 1. Masalah yang disasar (bukti)

| # | Masalah | Bukti |
|---|---------|-------|
| M1 | Route dirender dua kali: halaman route di-mount tersembunyi, sementara UI asli dirender dari `routeMap` | `routes/+layout.svelte:191-196`, `lib/layouts/WorkspaceArea.svelte:32-48` |
| M2 | Tidak ada `goto()` → URL tidak pernah berubah; reload tidak bisa restore workspace | grep `$app/navigation` = 0 match |
| M3 | `routeMap` dan test-nya tidak sinkron; test menyalin implementasi (false green) | `lib/utils/routeMap.ts` tidak punya `/projects` & `/maintenance`, tapi `routeMap.test.ts:17,53` punya |
| M4 | Deep link membuka fitur yang sudah dihapus → diam-diam jatuh ke Dashboard | `lib/hooks/useDeepLink.svelte.ts:21-26` (`/projects?id=`) |
| M5 | Page chrome bertumpuk: `ContentLayout` + `.tab-instance padding:40px` + `MainLayout p-6` | `WorkspaceArea.svelte:43`, `WorkspaceArea.svelte:84`, `company/read/Index.svelte:53`, `routes/+page.svelte:39`, `SystemStats.svelte:121`, `ActivityLogList.svelte:33`, `ProcurementList.svelte:140` |
| M6 | 24 call site `tabsState.openTab(id, title, path, icon)` menduplikasi metadata (title/icon/path) | grep `tabsState.openTab` = 24 match |
| M7 | Logic fitur `files` tinggal di `routes/` (bukan `features/`) | `routes/files/{+page.svelte (403 baris), files.stores.ts, files.utils.ts}` |

---

## 2. Target arsitektur

Satu registry navigasi, dua lapis supaya bisa dites di Node tanpa kompilasi Svelte:

- `pages.meta.ts` — data murni (tanpa import `.svelte`): `id`, `path`, `aliases`, `titleKey`, `fallbackTitle`, `icon`, `group`, `order`.
- `pages.components.ts` — map `PageId → component` (satu-satunya tempat import `.svelte`).
- `index.ts` — `resolvePage()`, `getPageComponent()`, `openPage()`.

```mermaid
flowchart LR
    M["pages.meta.ts<br/>data murni + tipe PageId"] --> S["Sidebar / Navbar / Search / DeepLink"]
    M --> R["resolvePage(path)"]
    C["pages.components.ts<br/>id → Svelte component"] --> W["WorkspaceArea"]
    R --> W
    T["openPage(id, opts)"] --> TS["tabsState.openTab"]
    S --> T
    W --> P["features/**/Index.svelte"]
```

**API freeze (dibuat di Phase 0, read-only setelahnya):**

```ts
export type PageId =
  | "dashboard" | "companies" | "files" | "procurement"
  | "reports" | "logs" | "backup" | "settings"
  | "notes" | "events" | "trash";

export interface PageMeta {
  id: PageId;
  path: string;                // path kanonik, mis. "/companies"
  aliases?: string[];          // mis. ["/assets"]
  titleKey: string;            // kunci i18n, mis. "sidebar.company"
  fallbackTitle: string;       // judul tab bila i18n tidak dipakai
  icon: string;
  group: "general" | "analytics" | "administration" | "utility";
  order: number;               // urutan sidebar
}

export const PAGES: readonly PageMeta[];
export function resolvePage(pathWithQuery: string): PageMeta | null; // strip "?query"
export function getPageComponent(id: PageId): Component;
export function openPage(id: PageId, opts?: {
  tabId?: string; path?: string; parentId?: string; title?: string;
}): void;
```

Catatan: `openPage` hidup di `src/lib/navigation/index.ts`, **bukan** di `tabs.svelte.ts`,
supaya `tabs.svelte.ts` tidak jadi file rebutan antar-workstream.

---

## 3. Keputusan yang harus dikonfirmasi

| ID | Pertanyaan | Rekomendasi |
|----|-----------|-------------|
| D1 | Sumber kebenaran navigasi: tab-store (tanpa URL) atau SvelteKit URL (`goto` + `page`)? | **Tab-store** untuk batch ini. URL sync = proyek terpisah (butuh restore/back-forward design). |
| D2 | Blok `{@render children()}` tersembunyi di `+layout.svelte`: hapus atau pertahankan? | **Hapus** (hilangkan double mount). Route file tetap ada dan tetap jadi sumber komponen registry. |
| D3 | Pemilik lebar/padding halaman: `ContentLayout` (di `WorkspaceArea`) atau `MainLayout` (di tiap page)? | **`ContentLayout`**; buang `MainLayout` dari 5 halaman. `MainLayout.svelte` tidak dihapus, hanya tidak dipakai. |
| D4 | Deep link `civly://...?id=` untuk entitas yang sudah tidak ada (project): | **Toast "Data tidak ditemukan" + tetap di tab aktif**, jangan fallback diam-diam ke Dashboard. |
| D5 | Path tak dikenal: fallback Dashboard atau halaman kosong? | **Tetap fallback Dashboard + `console.warn` di dev** (tanpa perubahan UI), dikunci oleh test. |

---

## 4. Fase eksekusi

### Phase 0 — Serial (wajib duluan, ±1 PR, tanpa perubahan perilaku)

Buat kontrak registry saja; belum ada yang memakainya.

- [ ] `src/lib/navigation/pages.meta.ts` — `PageId`, `PageMeta`, `PAGES` (11 page), `resolvePage`.
- [ ] `src/lib/navigation/pages.components.ts` — `getPageComponent` (static import, **bukan** lazy, agar bundle & perilaku tidak berubah).
- [ ] `src/lib/navigation/index.ts` — re-export + `openPage` (memanggil `tabsState.openTab` dengan metadata dari `PAGES`).
- [ ] `src/lib/navigation/pages.meta.test.ts` — id/path unik, semua group terisi, resolve query/hash, unknown → `null`, **tidak ada** `/projects` & `/maintenance`.

**Acceptance:** `pnpm check` + `pnpm test` hijau. Belum ada file lama yang diubah.

> Semua workstream Phase 1 **hanya membaca** Phase 0. Ini yang membuat Phase 1 paralel tanpa konflik.

---

### Phase 1 — Paralel (4 workstream, file ownership eksklusif)

#### S1 — Routing core
**Files:** `lib/layouts/WorkspaceArea.svelte`, `routes/+layout.svelte`, hapus `lib/utils/routeMap.ts` + `routeMap.test.ts`, `tests/e2e/core/route-coverage.spec.ts` (komentar).

- `WorkspaceArea`: `resolvePage(tab.path)` → `getPageComponent(page.id)`; `null` → Dashboard + `console.warn`.
- `+layout.svelte`: hapus blok `display:none` (baris 191-196). Pertahankan `let { children } = $props()`; jika `svelte-check` protes unused, tambahkan `void children;` dengan komentar alasannya.
- Hapus `routeMap.ts` (konsumennya hanya `WorkspaceArea`).
- Update komentar `route-coverage.spec.ts` yang menyebut hidden container.

**Acceptance:** `pnpm check`, `pnpm test`, e2e `core/route-coverage.spec.ts` + `core/navigation.spec.ts` hijau.

#### S2 — Shell navigation sources
**Files:** `lib/layouts/partials/Sidebar.svelte`, `lib/layouts/partials/Navbar.svelte`, `features/core/quick-create/parts/QuickActionsPanel.svelte`, `lib/components/organisms/permission-gate-modal/permission-gate.store.svelte.ts`, `features/core/search/parts/SearchModal.svelte`, `features/core/search/stores/navigation.stores.ts`, + test terkait (`Sidebar.test.ts`, `Navbar.test.ts`, test search).

- Sidebar: `sections` di-`$derived` dari `PAGES` + `group`/`order` (label tetap dari `t(titleKey)`).
- Navbar (notes/trash/events), quick-create, permission-gate, search → `openPage(id)`.
- **Tidak mengubah** label, urutan visual, atau ikon.

**Acceptance:** e2e `core/navigation.spec.ts`, `core/route-coverage.spec.ts`, `core/navbar-features.spec.ts` hijau; jumlah item sidebar sama.

#### S3 — Page chrome (layout owner)
**Files:** `routes/+page.svelte`, `features/management/company/read/Index.svelte`, `features/analytics/report/parts/SystemStats.svelte`, `features/analytics/activity-log/parts/ActivityLogList.svelte`, `features/management/procurement/read/parts/ProcurementList.svelte`, + test yang memakai `MockMainLayout`.

- Hapus wrapper `<MainLayout>` + import-nya (5 file).
- `routes/+page.svelte`: sekalian ganti `openTab` → `openPage` (file ini milik S3, jadi tidak bentrok dengan S4).
- `MainLayout.svelte` **tidak dihapus**; `shared/test/MockMainLayout.svelte` boleh tetap.

**Acceptance:** padding/centering dicek manual di Dashboard, Perusahaan, Statistik Sistem, Log Aktivitas, Pengadaan; e2e terkait hijau; `pnpm test`.

#### S4 — Feature call sites
**Files:** `features/management/company/read/parts/CompanyDetail.svelte`, `features/management/procurement/read/parts/{ProcurementDetail,ProcurementFilePreview}.svelte`, `routes/files/+page.svelte`.

- 24 `openTab` → `openPage` (kecuali yang sudah dimiliki S2/S3).
- Pertahankan `tabId` dinamis (`company-${id}`, `procurement-${id}`), `parentId`, dan `path` ber-query.

**Acceptance:** `pnpm check` + `pnpm test`; smoke e2e company-detail & procurement-detail.

---

### Phase 2 — Paralel (setelah Phase 1 merge, opsional/berikutnya)

| Stream | Files (eksklusif) | Catatan |
|--------|-------------------|---------|
| S5 — pindahkan `files` ke `features/content/files/{read,shared}` | `routes/files/**` → `features/content/files/**`, 1 baris import di `pages.components.ts` | Setelah S4 (file sama) |
| S6 — i18n sweep | Hanya file yang masih punya string hardcoded (mis. `company/read/Index.svelte`, `company-modal/Index.svelte`) | Setelah S3 |
| S7a — pecah `ProcurementDetail.svelte` (1026 baris) | `features/management/procurement/read/parts/ProcurementDetail*` | Setelah S4 |
| S7b — pecah `PreferencesPanel.svelte` (888) | `features/settings/preferences/parts/**` | Independen |
| S7c — pecah `CompanyDetail.svelte` (707) | `features/management/company/read/parts/CompanyDetail*` | Setelah S4 |
| S8 — docs alignment | `AGENTS.md`, `desktop/REFRACTOR_PLAN.md` | Hapus referensi `/projects`, `/maintenance`, `features/management/project` |

---

## 5. Dependency & conflict matrix

| Stream | Depends on | Boleh paralel dengan | Menyentuh registry? |
|--------|-----------|----------------------|---------------------|
| Phase 0 | — | — | membuat |
| S1 | Phase 0 | S2, S3, S4 | baca |
| S2 | Phase 0 | S1, S3, S4 | baca |
| S3 | Phase 0 | S1, S2, S4 | baca |
| S4 | Phase 0 | S1, S2, S3 | baca |
| S5 | S1, S4 | S6, S7 | 1 baris import |
| S6 | S3 | S5, S7 | tidak |
| S7a/b/c | S4 (a, c) | S5, S6 | tidak |

**Aturan:** satu file hanya boleh dimiliki satu stream. `pages.meta.ts` / `pages.components.ts` /
`index.ts` read-only setelah Phase 0 (kecuali 1 baris import di S5).

**Merge order Phase 1:** bebas (S1–S4 tidak berbagi file). Rekomendasi: S1 dulu agar `routeMap`
hilang lebih awal, lalu S2/S3/S4.

---

## 6. Risiko & mitigasi

| Risiko | Dampak | Mitigasi |
|--------|--------|----------|
| Menghapus hidden `children` mematikan side effect `onMount` di halaman route | Data tidak termuat | Hanya `routes/+page.svelte` & `routes/files/+page.svelte` punya `onMount`; dashboard tetap ter-mount via tab, files tidak pernah di-URL. Diverifikasi e2e route-coverage. |
| SvelteKit komplain layout tidak merender `children` | Build gagal | `pnpm check` + `pnpm build` di S1; fallback: bungkus `{#if false}{@render children()}{/if}` (didokumentasikan, bukan default). |
| Perubahan padding karena `MainLayout` dilepas | Visual bergeser | `ContentLayout` + `.tab-instance` sudah memberi `40px`; screenshot manual 5 halaman sebelum/sesudah. |
| Judul tab berubah | Test e2e gagal | `fallbackTitle` disalin persis dari string saat ini; test parity di Phase 0. |
| `MainLayout` jadi dead code | Kebingungan | Dibiarkan (golden rule: jangan hapus tanpa izin); catat di S8 untuk keputusan terpisah. |
| Import statis registry menambah bundle | Startup | Tidak berubah dari sekarang (routeMap juga statis). Lazy-load = follow-up terpisah. |

---

## 7. Definition of Done (per stream)

1. `cd desktop && pnpm check` — 0 error.
2. `cd desktop && pnpm test` — semua hijau.
3. E2E relevan stream hijau (`pnpm test:e2e:spec -- tests/e2e/core` minimal).
4. `grep -r "routeMap" src/` = 0 hasil (setelah S1).
5. `grep -rn "tabsState.openTab" src/` hanya tersisa di `lib/navigation/index.ts` + `tabs.svelte.ts` (setelah S2–S4).
6. Tidak ada perubahan perilaku yang tidak tercantum di §3.

---

## 8. Rollback

- Phase 0 aditif → revert aman kapan saja.
- Phase 1 per stream = commit terpisah → `git revert` per stream.
- Tidak ada migrasi data / perubahan backend / perubahan format lokal SQLite.

---

## 9. Status eksekusi (Phase 0 + Phase 1 selesai)

| Item | Hasil |
|------|-------|
| Phase 0 registry | ✅ `src/lib/navigation/{pages.meta,pages.components,open-page,index}.ts` + 8 test |
| S1 routing core | ✅ hidden render dihapus, `routeMap.ts`/test dihapus, deep link via registry + toast |
| S2 shell nav | ✅ Sidebar/Navbar/quick-create/permission-gate/search dari registry |
| S3 page chrome | ✅ `MainLayout` dilepas dari 5 halaman (komponen tetap ada) |
| S4 feature call sites | ✅ company/procurement/files → `openPage` |
| Verifikasi | `pnpm check` 0 error/0 warning · 175 file / 1921 test lulus · `pnpm build` sukses |
| Sisa | E2E belum jalan (browser Playwright belum ter-install di mesin ini) |

Deviasi kecil dari plan:
- `routes/+layout.svelte` tidak lagi mendestrukturisasi `children` (bukan `void children`) supaya bebas warning `state_referenced_locally`.
- Tiga call site di `company/read/Index.svelte` + `ProcurementList.svelte` (milik S3) dikonversi oleh lead setelah stream selesai, menutup gap pembagian file.
- Deep link kini memakai `openPage`; import internal memakai modul spesifik (`open-page`, `pages.meta`) agar tidak ada siklus lewat barrel `$lib/navigation`.
- `company/read/Index.svelte` sekarang top-aligned (dulu stretch karena `MainLayout`), konsisten dengan halaman lain; perlu spot-check visual.

