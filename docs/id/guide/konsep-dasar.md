# Konsep Dasar

Empat hal yang perlu dipahami sebelum mulai memakai Civly.

## Perusahaan, Pengadaan, Dokumen, dan Event
- **Perusahaan** adalah pemegang atau mitra pengadaan. Data kontaknya dipakai berulang di banyak pengadaan.
- **Pengadaan** adalah pekerjaannya: anggaran, tenggat, pejabat, tugas, aset, dan acaranya.
- **Dokumen** adalah berkas yang menempel pada sebuah pengadaan, atau berkas lepas yang Anda unggah sendiri.
- **Event** (Kalender Acara) adalah jadwal rapat dan tenggat, dan bisa dikaitkan ke satu pengadaan.

Urutan kerjanya: buat **Perusahaan** → buat **Pengadaan** untuk perusahaan itu → lampirkan **Dokumen**, **Tugas**, dan **Aset** → jadwalkan **Event** → pantau semuanya di **Dasbor**.

## Offline-first
Setiap perubahan disimpan dulu di perangkat Anda. Bila server terhubung, perubahan dikirim ke server; bila tidak, perubahan menunggu dan semua fitur tetap bisa dipakai.

## Basic dan Subscription
Keduanya punya fitur yang sama. Bedanya hanya satu: **sinkronisasi online** tersedia pada Subscription. Pada Basic semua data tetap tersimpan lokal, dan aplikasi tidak pernah terkunci.

## Kapan butuh server?
| Kebutuhan | Tanpa server | Dengan server |
|---|---|---|
| Kelola perusahaan & pengadaan | ✅ | ✅ |
| Dokumen, kalender, catatan | ✅ | ✅ |
| Cadangan lokal (`.7z`) | ✅ | ✅ |
| Sinkronisasi antar perangkat | ❌ | ✅ |
| Tempat Sampah & Log Aktivitas | ❌ | ✅ |

## Perhatian
- Data lokal hanya ada di perangkat itu. Ganti komputer atau pasang ulang aplikasi tanpa cadangan berarti data lama tidak terbawa.
- Sinkronisasi tidak menggabungkan dua perangkat sekaligus secara langsung; perubahan dikirim berurutan lewat server.

## Kalau bermasalah
- Bingung harus mulai dari mana → buat satu **Perusahaan**, lalu satu **Pengadaan** untuk perusahaan tersebut.
- Tidak yakin butuh server → coba dulu tanpa server; hubungkan hanya saat data harus dibagi ke perangkat lain.
