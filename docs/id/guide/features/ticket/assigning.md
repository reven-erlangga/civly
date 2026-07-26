# Penugasan Tiket

Ketika tiket dibuat, ia dapat ditugaskan pada tingkat urgensi tertentu (Low, Medium, High, Critical).

## Penugasan Prioritas Otomatis (Clustering)
Jika Anda tidak menentukan prioritas saat membuat tiket, backend Civly secara otomatis mengelompokkan prioritas berdasarkan kata kunci pada deskripsi:
- Server mati, crash, atau isu keamanan otomatis ditingkatkan menjadi **Critical** atau **High**.
- Tugas biasa atau bug kecil default ke **Low** atau **Medium**.
