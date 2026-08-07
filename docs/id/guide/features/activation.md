# Fitur Activation


Fitur Aktivasi dan Lisensi mengontrol hak akses tier langganan berbasis perangkat (node-locked). Instansi tanpa aktivasi berjalan dalam **Basic Tier** yang terbatas, sedangkan kunci lisensi yang valid akan mengaktifkan **Subscription Tier**.

---

## Alur Arsitektur Aktivasi

Diagram di bawah ini menggambarkan bagaimana sistem memvalidasi tier status menggunakan fingerprint perangkat klien dan konfigurasi database:

```mermaid
graph TD
    Req[GraphQL Client Request] --> Hdr{Ada Header Hardware?}
    Hdr -->|Ada| Act[Query Tabel 'activations']
    Hdr -->|Tidak Ada| DefId[Fallback ke Machine ID lokal]
    
    DefId --> Basic[Basic Tier - Fitur Terbatas]
    
    Act --> Found{Record Ditemukan?}
    Found -->|Tidak| Basic
    Found -->|Ya| DateCheck{settings.activation.up_to >= NOW}
    
    DateCheck -->|Ya| Sub[Subscription Tier - Aktif]
    DateCheck -->|Tidak| Basic
```

---

## Perbandingan Fitur Tier

| Fitur | Basic Tier | Subscription Tier |
| :--- | :---: | :---: |
| **Mode Eksekusi** | Offline Saja | Offline + Sinkronisasi Online |
| **CRUD Company/Proyek** | ✅ Lokal saja | ✅ Lokal + Sinkron |
| **Dokumen, Event, Kalender** | ✅ Lokal saja | ✅ Lokal + Sinkron |
| **Backup & Restore** | ✅ Lokal saja | ✅ Lokal + Sinkron |
| **Sinkronisasi Online** | ❌ Diblokir |  Aktif |

> **Sinkronisasi online adalah satu-satunya keuntungan langganan.** Semua fitur
> lainnya identik antara tier Basic dan Subscription.

> [!IMPORTANT]
> - **Satu Perangkat**: 1 kunci lisensi hanya berlaku untuk 1 fingerprint PC.
> - **Kebutuhan Header**: Aplikasi desktop klien wajib mengirimkan header hardware dan identifikasi yang akan digunakan backend untuk membangun fingerprint perangkat. Header yang diperlukan:
>   - `X-Machine-UUID`
>   - `X-Motherboard-UUID`
>   - `X-CPU-ID`
>   - `X-System-UUID`
>   - `X-Disk-Serial`
>   - `X-MAC-Address`
>   - `X-App-Version`
>   - `X-IP`


