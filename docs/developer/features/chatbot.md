# Chatbot Developer Docs

## Architectural Flow

Here is the flow of document chunking and local NLP search processing:

```mermaid
graph TD
    subgraph Document Ingestion
        A[Upload Document Metadata] --> B[Extracted Text Check]
        B -- Yes --> C[Split Text into 500-char Chunks with 100-char overlap]
        C --> D[Save chunks to MongoDB document_chunks]
    end

    subgraph Chat Execution
        E[User Chat Prompt] --> F[Save user message to MongoDB chat_history]
        F --> G[Tokenize & Detect Language EN/ID]
        G --> H[Check Greeting/FAQ Rules]
        H -- Greeting Match --> I[Return pre-defined greeting message]
        H -- Search Match --> J[Retrieve chunks & rank via BM25]
        J --> K[Split chunks to sentences & rank via Cosine Similarity + Levenshtein]
        K --> L[Select Top 3 sentences grouped by document source]
        L --> M[Format citation response & return to user]
        M --> N[Save assistant message to MongoDB chat_history]
    end
```

## Key Capabilities & Algorithms

- **BM25 Scoring**: Evaluates keyword relevance in document chunks. It handles word frequency saturation and document length normalization far better than raw TF-IDF.
- **Cosine Similarity**: Ranks individual sentences inside the top matching document chunks by constructing TF vectors.
- **Fuzzy Token Matching**: Uses Levenshtein distance to allow typo tolerance when users query terms (e.g., matching "angaran" with "anggaran").
- **Language Detection & Stopwords**: Automatically detects query language based on common stopword count (English vs Indonesian) and filters them out to perform precise keyword search.
- **Zero-Latency Fallback**: Runs 100% locally in Rust in under 10ms. Ollama remains fully intact but bypassed for future switch.

## Codebase Structure

The chatbot feature is structured using a NestJS-style modular architecture:
- **`mod.rs`**: Declares submodules and exposes resolvers and types.
- **`types.rs`**: Defines GraphQL objects (`UploadedDocument`, `UploadedDocumentInput`, `ChatMessage`).
- **`service.rs`**: Implements search algorithms (`calculate_bm25_scores`, `calculate_cosine_similarity`, `levenshtein`, `detect_is_indonesian`) and main business logic.
- **`controller.rs`**: Implements GraphQL resolvers (`ChatbotQuery` and `ChatbotMutation`).

---

## Chat Usage Examples

### 1. Simple Greeting Chat
If a user greets the chatbot, it detects the language and returns a localized response.

**GraphQL Mutation:**
```graphql
mutation SendChat($message: String!) {
  chat(message: $message)
}
```

**Variables:**
```json
{
  "message": "Halo, siapa kamu?"
}
```

**Response:**
```json
{
  "data": {
    "chat": "Halo! Saya adalah asisten Civly. Saya di sini untuk membantu Anda mencari informasi dari dokumen yang diunggah. Silakan tanyakan apa saja terkait dokumen Anda!"
  }
}
```

### 2. Document-based Search Query
If a user asks about uploaded documents, the engine retrieves matching sentences and formats a cited response.

**Variables:**
```json
{
  "message": "Apa isi tentang anggaran Civly?"
}
```

**Response:**
```json
{
  "data": {
    "chat": "Berdasarkan dokumen Anda:\n\n📄 **anggaran_2026.pdf**:\n- \"Dokumen ini membahas tentang anggaran Civly untuk pengembangan infrastruktur publik sebesar 5 Miliar Rupiah.\"\n- \"Target realisasi anggaran adalah kuartal ketiga tahun 2026.\""
  }
}
```

