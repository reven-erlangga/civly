# `lib/stores` — Konvensi State Management

Dokumen ini adalah **sumber kebenaran** untuk cara menulis store di `desktop/src/lib/stores`.
Guardrail otomatisnya ada di `stores.convention.test.ts` (dijalankan oleh `pnpm test`).

> Stack: **Svelte 5 runes** (`$state` / `$derived`). Tidak ada library state pihak ketiga.
> Alasan & opsi alternatif ada di bagian [“Kenapa bukan library pihak ketiga?”](#kenapa-bukan-library-pihak-ketiga).

---

## 1. Struktur: satu folder per store

```
lib/stores/
  README.md
  stores.convention.test.ts        ← guardrail; satu-satunya file di root
  tabs/
    tabs.svelte.ts                 ← state module
    tabs.test.ts                   ← co-located test
  ui/
    ui.svelte.ts
    ui.test.ts
  companies/
    companies.svelte.ts
    companies.test.ts
  projects/
    projects.svelte.ts
    projects.test.ts
  highlight/
    highlight.svelte.ts
    highlight.test.ts
  confirm/
    confirm.svelte.ts
  toast/
    toast.svelte.ts
  file-lock/                       ← legacy (svelte/store)
    file-lock.store.ts
    file-lock.store.test.ts
```

Aturan:

- Nama folder dan file **kebab-case**.
- Nama state module = nama folder: `tabs/tabs.svelte.ts` (bukan `index.svelte.ts`).
- Test co-located: `<folder>.test.ts`.
- File bantu lain boleh berada di folder yang sama (`*.ts`), tetapi **hanya satu state module** per folder.
- **Tidak ada** `index.ts` per folder sebagai barrel — import langsung ke state module
  (barrel memicu eager import dan siklus modul).

## 2. Suffix file: kenapa `.svelte.ts`?

Runes hanya dikompilasi oleh compiler Svelte di file `.svelte`, `.svelte.js`, atau `.svelte.ts`.
Menulis `$state` di file `.ts` biasa akan gagal (`rune_outside_svelte`). Karena itu:

| Suffix | Isi | Status |
|---|---|---|
| `*.svelte.ts` | Store reaktif (mengandung runes) | ✅ wajib untuk store baru |
| `*.store.ts` | Store legacy berbasis `svelte/store` | 🔒 dibekukan, jangan tambah baru |
| `*.ts` | Helper/data murni, tanpa reaktivitas | ✅ untuk non-state |

Suffix `.svelte` adalah penanda reaktivitas, bukan bagian dari nama domain.
`tabs/tabs.svelte.ts` adalah penamaan yang benar dan idiomatik.

## 3. Aturan export

**Singleton** (satu instance untuk seluruh app) — bentuk default:

```ts
// lib/stores/toast/toast.svelte.ts
class ToastState {
    visible = $state(false);
    message = $state("");
}

export const toastState = new ToastState();
```

- Nama class: `<Domain>State`
- Nama instance: `<domain>State` (bukan `<domain>Store`)
- Mutasi state lewat **method class**, bukan fungsi bebas:

```ts
class ToastState {
    show(message: string) { /* ... */ }
    hide() { /* ... */ }
}
```

**Factory** (butuh banyak instance, mis. per komponen):

```ts
export function createXxxStore() { /* ... */ }
```

- Jangan mengekspor singleton **dan** factory dari modul yang sama.
- Helper test yang mengekspos reset singleton diberi `/** @internal */`
  dan nama `_resetTestInstance()`.

**Store komponen** (`lib/components/**/*.store.svelte.ts`) hanya mengekspor class
dan di-instansiasi di komponennya:

```ts
export class SelectStore {
    open = $state(false);
}
```

Perbedaan dengan `lib/stores/`: `lib/stores` = state global aplikasi,
`lib/components/**` = state lokal komponen.

## 4. Aturan isi

- Persistensi (`localStorage`, Tauri/SQLite) **di dalam store**, bukan di komponen.
- Jangan mencampur `svelte/store` (`writable`/`derived`) dengan runes dalam satu modul.
- Turunan state memakai `$derived`, bukan variabel manual yang di-sync.
- Jangan menyimpan data turunan yang bisa dihitung (`filteredX`, `totalX`).
- Satu store = satu tanggung jawab. Kalau melewati ~300 baris dan menangani
  domain berbeda, pecah (contoh kandidat: `ui/ui.svelte.ts`).

## 5. Daftar store saat ini

| Folder | Export | Scope | Catatan |
|---|---|---|---|
| `ui/` | `uiState` | Shell: panel, layout, permission, server URL | 82 import; kandidat dipecah |
| `tabs/` | `tabsState` | Tab workspace | sumber kebenaran tab |
| `toast/` | `toastState` | Toast global | auto-hide timer |
| `confirm/` | `confirmState`, `askConfirm()` | Dialog konfirmasi | `window.confirm` tidak jalan di Tauri |
| `companies/` | `companiesState` | Cache company dari SQLite | duplikasi dengan feature store (P2) |
| `projects/` | `projectsState` | Data project/file lokal | — |
| `highlight/` | `highlightState` | Highlight dokumen | persist localStorage |
| `file-lock/` | `fileLockState` | Cache plaintext file terkunci | 🔒 legacy `svelte/store` |

## 6. Menambah store baru

1. Buat folder `lib/stores/<domain>/` (kebab-case).
2. Tambah `<domain>.svelte.ts`, class `<Domain>State`, export `<domain>State`.
3. Taruh I/O & persistensi di dalam store (atau `services/`).
4. Tambah `<domain>.test.ts` di folder yang sama.
5. Tambah barisnya ke tabel §5.
6. `pnpm test` — guardrail akan menolak nama, suffix, atau struktur yang melanggar.

## 7. Kenapa bukan library pihak ketiga?

| Kandidat | Kenapa belum dipakai |
|---|---|
| Nanostores | Populer & ringan, tapi atom imutabel. Store di sini class-heavy dengan banyak method; migrasi menambah model reaktivitas kedua (`$store` vs runes) tanpa manfaat fungsional. |
| TanStack Store | Overkill; devtools tidak jadi kebutuhan saat ini. |
| TanStack Query | Server state — sudah ditangani Apollo. |
| XState | Hanya berguna kalau ada state machine kompleks. |

Kalau nanti butuh state yang dipakai **di luar Svelte** (worker, modul non-komponen,
sharing lintas framework), Nanostores baru masuk akal. Karena pemakai store hanya
mengakses `xxxState`, penggantian implementasi per store bisa dilakukan tanpa
mengubah call site. Keputusan ulang harus lewat plan terpisah.
