# Quick Create & Menu Konteks

## Quick Create (Aksi Cepat)

Tombol **Quick Actions** (ikon ⚡ di bilah navigasi) membuka panel **Quick Create** berisi pintasan cepat:

- Membuat cadangan (backup) sekarang.
- Membuka halaman/tindakan umum tanpa berpindah tab.

## Menu Konteks (Klik Kanan)

Hampir semua item di aplikasi mendukung **klik kanan** untuk membuka menu konteks:

| Konteks | Menu |
|---|---|
| Kartu Pengadaan | Buka, Properties, Edit, Log Aktivitas, Hapus |
| Tugas / Event / Berkas di detail pengadaan | Properties, Edit, Hapus |

Menu konteks ditutup dengan mengklik di luar menu atau menekan `Esc`.

> [!IMPORTANT]
> Aksi **Hapus** selalu meminta konfirmasi melalui dialog khusus. Di lingkungan desktop (Tauri), `window.confirm()` tidak didukung, sehingga semua konfirmasi memakai dialog bawaan aplikasi.
