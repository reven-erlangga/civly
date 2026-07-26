# Civly Project Customization Rules

## PC Fingerprint Authentication Workflow
Mekanisme autentikasi pada project ini tidak menggunakan layar login tradisional, melainkan didasarkan pada identitas PC Hardware Fingerprint klien:
1. Klien mengirimkan spesifikasi hardware via header HTTP berikut:
   - `X-Machine-UUID`
   - `X-Motherboard-UUID`
   - `X-CPU-ID`
   - `X-System-UUID`
   - `X-Disk-Serial`
   - `X-MAC-Address`
2. Pada pemanggilan pertama mutation `activate_license`, backend mencatat dan mengikat (bind) gabungan fingerprint tersebut ke License Key yang bersangkutan.
3. Untuk setiap request berikutnya dan mutation `heartbeat_license`, backend memverifikasi apakah fingerprint pengirim cocok dengan yang terikat pada lisensi. Jika berbeda, akses ditolak.

## Contact Censoring
Fitur sensor kontak (`censor`) berjalan secara eksklusif internal di backend saja (tidak memiliki representasi UI terpisah di desktop client).

## Headless Backend
Backend dijalankan sebagai server GraphQL-only. Endpoint root `/` secara otomatis melakukan redirect ke GraphQL Playground `/graphql` untuk mempermudah testing mandiri.
