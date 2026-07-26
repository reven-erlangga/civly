# Chatbot API Reference

# Chatbot Feature Types

## Objects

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

## Inputs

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


# Chatbot Feature Queries

## `chatHistory`
Retrieves up to 50 previous dialogue exchanges from MongoDB.

### Request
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
Lists all uploaded documents stored in the database.

### Request
```graphql
query ListDocuments {
  documents {
    fileId
    fileName
    fileSize
  }
}
```


# Chatbot Feature Mutations

## `saveDocument`
Ingests document metadata and splits extracted text into overlapping segments for RAG search.

### Request
```graphql
mutation IngestDoc($input: UploadedDocumentInput!) {
  saveDocument(docData: $input)
}
```

### Variables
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
Sends a query to the chatbot. It ranks documents, binds context, prompts Ollama, saves the response, and returns the message.

### Request
```graphql
mutation AskAI($msg: String!) {
  chat(message: $msg)
}
```

### Variables
```json
{
  "msg": "How to resolve Caddy port issues?"
}
```

### Response Example
```json
{
  "data": {
    "chat": "Untuk menyelesaikan masalah port Caddy, periksa pemetaan Caddyfile di dalam Docker Compose."
  }
}
```


