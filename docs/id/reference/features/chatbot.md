# Chatbot API Reference

# Tipe Data Fitur Chatbot

## Objek

### ChatMessage
```graphql
type ChatMessage {
  role: String!
  content: String!
}
```

### UploadedDocument
```graphql
type UploadedDocument {
  fileId: String!
  fileName: String!
  filePath: String!
  fileUrl: String!
  fileSize: Int!
  fileType: String!
  extractedText: String
}
```

## Input

### UploadedDocumentInput
```graphql
input UploadedDocumentInput {
  fileId: String!
  fileName: String!
  filePath: String!
  fileUrl: String!
  fileSize: Int!
  fileType: String!
  extractedText: String
}
```


# Query Fitur Chatbot

## `chatHistory`
Mengambil hingga 50 dialog percakapan sebelumnya dari database MongoDB.

### Permintaan (Request)
```graphql
query ViewChatHistory {
  chatHistory {
    role
    content
  }
}
```

---

## `documents`
Mengambil daftar dokumen yang diunggah ke sistem.

### Permintaan (Request)
```graphql
query ListDocuments {
  documents {
    fileId
    fileName
    fileSize
  }
}
```


# Mutasi Fitur Chatbot

## `saveDocument`
Menyimpan metadata dokumen dan membagi teks terekstraksi menjadi beberapa potongan paragraf dengan overlap untuk pencarian RAG.

### Permintaan (Request)
```graphql
mutation IngestDoc($input: UploadedDocumentInput!) {
  saveDocument(docData: $input)
}
```

### Variabel (Variables)
```json
{
  "input": {
    "fileId": "doc-99",
    "fileName": "guide.txt",
    "filePath": "/docs/guide.txt",
    "fileUrl": "http://example.com/guide.txt",
    "fileSize": 300,
    "fileType": "text/plain",
    "extractedText": "To resolve Caddy port issues, check the Caddyfile mapping inside Docker Compose."
  }
}
```

---

## `chat`
Mengirimkan pertanyaan ke chatbot. Memproses perankingan dokumen, mengikat konteks, mengirim ke Ollama, menyimpan respons, dan mengembalikan jawaban.

### Permintaan (Request)
```graphql
mutation AskAI($msg: String!) {
  chat(message: $msg)
}
```

### Variabel (Variables)
```json
{
  "msg": "How to resolve Caddy port issues?"
}
```

### Contoh Tanggapan (Response)
```json
{
  "data": {
    "chat": "Untuk menyelesaikan masalah port Caddy, periksa pemetaan Caddyfile di dalam Docker Compose."
  }
}
```


