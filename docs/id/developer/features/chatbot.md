# Dokumentasi Developer Chatbot

## Aliran Arsitektur

Berikut adalah aliran pemecahan dokumen (chunking) dan proses pencarian NLP lokal:

```mermaid
graph TD
    subgraph Ingest Dokumen
        A[Unggah Metadata Dokumen] --> B[Periksa Teks Terekstraksi]
        B -- Ada Teks --> C[Pecah Teks menjadi Potongan 500 karakter dengan overlap 100 karakter]
        C --> D[Simpan potongan teks ke MongoDB document_chunks]
    end

    subgraph Eksekusi Chat
        E[Pesan Chat Pengguna] --> F[Simpan pesan user ke MongoDB chat_history]
        F --> G[Tokenisasi & Deteksi Bahasa EN/ID]
        G --> H[Periksa Aturan Sapaan/FAQ]
        H -- Sapaan Cocok --> I[Kembalikan pesan sapaan bawaan]
        H -- Pencarian Cocok --> J[Ambil potongan dokumen & peringkatkan via BM25]
        J --> K[Pecah potongan menjadi kalimat & peringkatkan via Cosine Similarity + Levenshtein]
        K --> L[Pilih 3 kalimat terbaik dikelompokkan berdasarkan sumber dokumen]
        L --> M[Format respons kutipan & kembalikan ke pengguna]
        M --> N[Simpan respons asisten ke MongoDB chat_history]
    end
```

## Kemampuan Utama & Algoritma

- **BM25 Scoring**: Mengevaluasi relevansi kata kunci pada potongan dokumen. Algoritma ini menangani saturasi frekuensi kata dan normalisasi panjang dokumen jauh lebih baik daripada TF-IDF biasa.
- **Cosine Similarity**: Memperingkat kalimat individu di dalam potongan dokumen terbaik dengan membangun vektor TF (Term Frequency).
- **Fuzzy Token Matching**: Menggunakan jarak Levenshtein untuk toleransi salah ketik ketika pengguna mencari istilah tertentu (misalnya, mencocokkan "angaran" dengan "anggaran").
- **Deteksi Bahasa & Stopwords**: Mendeteksi bahasa kueri secara otomatis berdasarkan jumlah kata berhenti (stopwords) umum (Inggris vs Indonesia) dan menyaringnya untuk pencarian kata kunci yang lebih presisi.
- **Zero-Latency Fallback**: Berjalan 100% lokal di Rust dalam waktu kurang dari 10ms. Ollama tetap utuh tetapi dilewati untuk pengaktifan di masa mendatang.

## Struktur Kode

Fitur chatbot ini dirancang menggunakan arsitektur modular:
- **`mod.rs`**: Mendeklarasikan submodule dan mengekspos resolver utama serta tipe data.
- **`types.rs`**: Mendefinisikan objek GraphQL (`UploadedDocument`, `UploadedDocumentInput`, `ChatMessage`).
- **`service.rs`**: Mengimplementasikan algoritma pencarian (`calculate_bm25_scores`, `calculate_cosine_similarity`, `levenshtein`, `detect_is_indonesian`) dan logika bisnis utama.
- **`controller.rs`**: Mengimplementasikan resolver Query dan Mutation GraphQL (`ChatbotQuery` dan `ChatbotMutation`).

---

## Contoh Penggunaan Chat

### 1. Chat Sapaan Sederhana
Jika pengguna menyapa chatbot, sistem mendeteksi bahasa dan mengembalikan jawaban yang dilokalkan.

**GraphQL Mutation:**
```graphql
mutation SendChat($message: String!) {
  chat(message: $message)
}
```

**Variabel (Variables):**
```json
{
  "message": "Halo, siapa kamu?"
}
```

**Tanggapan (Response):**
```json
{
  "data": {
    "chat": "Halo! Saya adalah asisten Civly. Saya di sini untuk membantu Anda mencari informasi dari dokumen yang diunggah. Silakan tanyakan apa saja terkait dokumen Anda!"
  }
}
```

### 2. Kueri Pencarian Berbasis Dokumen
Jika pengguna bertanya tentang dokumen yang diunggah, mesin pencari akan mengambil kalimat yang cocok dan memformat respons dengan kutipan dokumen.

**Variabel (Variables):**
```json
{
  "message": "Apa isi tentang anggaran Civly?"
}
```

**Tanggapan (Response):**
```json
{
  "data": {
    "chat": "Berdasarkan dokumen Anda:\n\n📄 **anggaran_2026.pdf**:\n- \"Dokumen ini membahas tentang anggaran Civly untuk pengembangan infrastruktur publik sebesar 5 Miliar Rupiah.\"\n- \"Target realisasi anggaran adalah kuartal ketiga tahun 2026.\""
  }
}
```

