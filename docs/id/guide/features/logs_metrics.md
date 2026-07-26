# Fitur Logs Metrics


Fitur sistem ini melacak penggunaan sumber daya aplikasi dan aktivitas pengguna:
- **Metrik Sistem**: Membaca footprint memori RAM kontainer secara real-time dengan membaca file sistem Linux `/proc/self/statm`.
- **Log Audit**: Mengambil log aktivitas sementara yang disimpan di dalam daftar (list) Redis `civly:actions`.

