use crate::entity::{company, procurement};
use crate::features::chatbot::types::{ChatMessage, UploadedDocument, UploadedDocumentInput};
use async_graphql::Result as FieldResult;
use sea_orm::*;

use mongodb::bson::{doc, Document as BsonDocument};

// Helper function to split text into overlapping chunks of a given size
pub fn chunk_text(text: &str, chunk_size: usize, overlap: usize) -> Vec<String> {
    let mut chunks = Vec::new();
    let chars: Vec<char> = text.chars().collect();
    let mut start = 0;

    while start < chars.len() {
        let end = std::cmp::min(start + chunk_size, chars.len());
        let chunk: String = chars[start..end].iter().collect();
        chunks.push(chunk);

        if end == chars.len() {
            break;
        }
        start += chunk_size - overlap;
    }
    chunks
}

// Levenshtein distance for fuzzy matching
pub fn levenshtein(a: &str, b: &str) -> usize {
    let a_len = a.chars().count();
    let b_len = b.chars().count();
    if a_len == 0 {
        return b_len;
    }
    if b_len == 0 {
        return a_len;
    }
    let mut dp = vec![0; b_len + 1];
    for j in 0..=b_len {
        dp[j] = j;
    }
    for (i, ca) in a.chars().enumerate() {
        let mut prev = dp[0];
        dp[0] = i + 1;
        for (j, cb) in b.chars().enumerate() {
            let temp = dp[j + 1];
            if ca == cb {
                dp[j + 1] = prev;
            } else {
                dp[j + 1] = std::cmp::min(dp[j] + 1, std::cmp::min(dp[j + 1] + 1, prev + 1));
            }
            prev = temp;
        }
    }
    dp[b_len]
}

// Stopwords lists
const EN_STOPWORDS: &[&str] = &[
    "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for", "with", "is", "are",
    "was", "were", "of", "it", "this", "that", "you", "your", "can", "do", "what", "how",
];
const ID_STOPWORDS: &[&str] = &[
    "yang",
    "di",
    "ke",
    "dari",
    "dan",
    "atau",
    "adalah",
    "ini",
    "itu",
    "untuk",
    "dengan",
    "pada",
    "sebagai",
    "juga",
    "anda",
    "kamu",
    "bisa",
    "apa",
    "saja",
    "ada",
    "bagaimana",
    "cara",
];

// Tokenizer that filters punctuation and converts to lowercase
pub fn tokenize(text: &str) -> Vec<String> {
    text.to_lowercase()
        .split_whitespace()
        .map(|s| {
            s.chars()
                .filter(|c| c.is_alphanumeric())
                .collect::<String>()
        })
        .filter(|s| !s.is_empty())
        .collect()
}

// Language detector: returns true if Indonesian, false if English
pub fn detect_is_indonesian(query_tokens: &[String]) -> bool {
    let mut id_count = 0;
    let mut en_count = 0;
    for token in query_tokens {
        if ID_STOPWORDS.contains(&token.as_str()) {
            id_count += 1;
        }
        if EN_STOPWORDS.contains(&token.as_str()) {
            en_count += 1;
        }
    }
    id_count >= en_count
}

// Helper to get a pseudorandom index based on timestamp nanoseconds
pub fn get_random_index(max: usize) -> usize {
    if max <= 1 {
        return 0;
    }
    use std::time::SystemTime;
    let nanos = SystemTime::now()
        .duration_since(SystemTime::UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(123456789);
    let mut x = nanos as u64;
    x ^= x << 13;
    x ^= x >> 7;
    x ^= x << 17;
    (x as usize) % max
}

// Cosine similarity between two float vectors
pub fn vector_cosine_similarity(a: &[f64], b: &[f64]) -> f64 {
    if a.is_empty() || b.is_empty() || a.len() != b.len() {
        return 0.0;
    }
    let dot_product: f64 = a.iter().zip(b).map(|(x, y)| x * y).sum();
    let norm_a: f64 = a.iter().map(|x| x * x).sum::<f64>().sqrt();
    let norm_b: f64 = b.iter().map(|y| y * y).sum::<f64>().sqrt();
    if norm_a > 0.0 && norm_b > 0.0 {
        dot_product / (norm_a * norm_b)
    } else {
        0.0
    }
}

// Jaccard similarity between query tokens and chunk text
pub fn calculate_jaccard_similarity(query_tokens: &[String], text_tokens: &[String]) -> f64 {
    if query_tokens.is_empty() || text_tokens.is_empty() {
        return 0.0;
    }
    let q_set: std::collections::HashSet<_> = query_tokens.iter().collect();
    let t_set: std::collections::HashSet<_> = text_tokens.iter().collect();

    let intersection = q_set.intersection(&t_set).count() as f64;
    let union = q_set.union(&t_set).count() as f64;

    if union > 0.0 {
        intersection / union
    } else {
        0.0
    }
}

// Normalized Levenshtein similarity between query tokens and chunk tokens
pub fn calculate_normalized_levenshtein(query_tokens: &[String], text_tokens: &[String]) -> f64 {
    if query_tokens.is_empty() || text_tokens.is_empty() {
        return 0.0;
    }
    let mut total_lev = 0.0;
    for q_tok in query_tokens {
        let mut max_tok_lev = 0.0;
        for t_tok in text_tokens {
            let max_len = std::cmp::max(q_tok.len(), t_tok.len()) as f64;
            if max_len > 0.0 {
                let sim = 1.0 - (levenshtein(q_tok, t_tok) as f64 / max_len);
                if sim > max_tok_lev {
                    max_tok_lev = sim;
                }
            }
        }
        total_lev += max_tok_lev;
    }
    total_lev / query_tokens.len() as f64
}

// Generate dense embedding vector via local Ollama
pub async fn generate_embedding(text: &str) -> Result<Vec<f64>, String> {
    let ollama_url =
        std::env::var("OLLAMA_URL").unwrap_or_else(|_| "http://ollama:11434".to_string());
    let endpoint = format!("{}/api/embeddings", ollama_url);

    let payload = serde_json::json!({
        "model": "all-minilm",
        "prompt": text
    });

    let client = reqwest::Client::new();
    let res = client
        .post(&endpoint)
        .json(&payload)
        .send()
        .await
        .map_err(|e| format!("Failed to contact Ollama for embeddings: {}", e))?;

    if res.status().is_success() {
        let val: serde_json::Value = res
            .json()
            .await
            .map_err(|e| format!("Failed to parse embeddings response: {}", e))?;
        if let Some(arr) = val.get("embedding").and_then(|v| v.as_array()) {
            let vec: Vec<f64> = arr.iter().filter_map(|v| v.as_f64()).collect();
            return Ok(vec);
        }
    }

    Err("Failed to get embedding from Ollama".to_string())
}

pub struct ChatbotService;

impl ChatbotService {
    pub async fn seed_initial_ai_document(mongo_client: &mongodb::Client) -> FieldResult<()> {
        let db = mongo_client.database("civly_chatbot");
        let doc_collection = db.collection::<BsonDocument>("documents");
        let chunks_collection = db.collection::<BsonDocument>("document_chunks");

        if let Ok(content) = std::fs::read_to_string("initial-ai.md") {
            let filter = doc! { "file_id": "initial-ai" };
            let doc_exists = doc_collection
                .find_one(filter.clone(), None)
                .await
                .ok()
                .flatten()
                .is_some();

            if doc_exists {
                let _ = doc_collection.delete_one(filter.clone(), None).await;
                let _ = chunks_collection
                    .delete_many(doc! { "file_id": "initial-ai" }, None)
                    .await;
            }

            let doc_to_insert = doc! {
                "file_id": "initial-ai",
                "file_name": "initial-ai.md",
                "file_path": "initial-ai.md",
                "file_url": "local://initial-ai.md",
                "file_size": content.len() as i32,
                "file_type": "text/markdown",
                "extracted_text": &content,
                "created_at": chrono::Utc::now().to_rfc3339(),
            };
            let _ = doc_collection.insert_one(doc_to_insert, None).await;

            let chunks = chunk_text(&content, 500, 100);
            for (i, chunk) in chunks.into_iter().enumerate() {
                // Get vector embedding for chunk (non-blocking fallback on failure)
                let vector = generate_embedding(&chunk).await.unwrap_or_default();
                let vector_bson =
                    mongodb::bson::to_bson(&vector).unwrap_or(mongodb::bson::Bson::Null);

                let chunk_doc = doc! {
                    "file_id": "initial-ai",
                    "file_name": "initial-ai.md",
                    "chunk_index": i as i32,
                    "text": chunk,
                    "embedding": vector_bson,
                    "created_at": chrono::Utc::now().to_rfc3339(),
                };
                let _ = chunks_collection.insert_one(chunk_doc, None).await;
            }
        }
        Ok(())
    }

    pub async fn get_chat_history(mongo_client: &mongodb::Client) -> FieldResult<Vec<ChatMessage>> {
        let db = mongo_client.database("civly_chatbot");
        let history_collection = db.collection::<BsonDocument>("chat_history");

        use mongodb::options::FindOptions;
        let find_options = FindOptions::builder()
            .sort(doc! { "created_at": 1 })
            .limit(50)
            .build();
        let mut cursor = history_collection
            .find(doc! {}, find_options)
            .await
            .map_err(|e| {
                async_graphql::Error::new(format!("Failed to query chat history: {}", e))
            })?;

        let mut list = Vec::new();
        while cursor
            .advance()
            .await
            .map_err(|e| async_graphql::Error::new(e.to_string()))?
        {
            let doc = cursor
                .deserialize_current()
                .map_err(|e| async_graphql::Error::new(e.to_string()))?;
            let role = doc.get_str("role").unwrap_or_default().to_string();
            let content = doc.get_str("content").unwrap_or_default().to_string();
            list.push(ChatMessage { role, content });
        }

        Ok(list)
    }

    pub async fn get_documents(
        mongo_client: &mongodb::Client,
    ) -> FieldResult<Vec<UploadedDocument>> {
        let db = mongo_client.database("civly_chatbot");
        let collection = db.collection::<BsonDocument>("documents");

        use mongodb::options::FindOptions;
        let filter = doc! {};
        let find_options = FindOptions::builder()
            .sort(doc! { "created_at": -1 })
            .build();
        let mut cursor = collection
            .find(filter, find_options)
            .await
            .map_err(|e| async_graphql::Error::new(format!("Failed to query MongoDB: {}", e)))?;

        let mut list = Vec::new();
        while cursor
            .advance()
            .await
            .map_err(|e| async_graphql::Error::new(e.to_string()))?
        {
            let doc = cursor
                .deserialize_current()
                .map_err(|e| async_graphql::Error::new(e.to_string()))?;

            let file_id = doc.get_str("file_id").unwrap_or_default().to_string();
            let file_name = doc.get_str("file_name").unwrap_or_default().to_string();
            let file_path = doc.get_str("file_path").unwrap_or_default().to_string();
            let file_url = doc.get_str("file_url").unwrap_or_default().to_string();
            let file_size = doc.get_i32("file_size").unwrap_or_default();
            let file_type = doc.get_str("file_type").unwrap_or_default().to_string();
            let extracted_text = doc.get_str("extracted_text").ok().map(|s| s.to_string());

            list.push(UploadedDocument {
                file_id,
                file_name,
                file_path,
                file_url,
                file_size,
                file_type,
                extracted_text,
            });
        }

        Ok(list)
    }

    pub async fn save_document(
        mongo_client: &mongodb::Client,
        doc_data: UploadedDocumentInput,
    ) -> FieldResult<bool> {
        let db = mongo_client.database("civly_chatbot");

        let doc_collection = db.collection::<BsonDocument>("documents");
        let doc_to_insert = doc! {
            "file_id": &doc_data.file_id,
            "file_name": &doc_data.file_name,
            "file_path": &doc_data.file_path,
            "file_url": &doc_data.file_url,
            "file_size": doc_data.file_size,
            "file_type": &doc_data.file_type,
            "extracted_text": &doc_data.extracted_text,
            "created_at": chrono::Utc::now().to_rfc3339(),
        };

        doc_collection
            .insert_one(doc_to_insert, None)
            .await
            .map_err(|e| {
                async_graphql::Error::new(format!(
                    "Failed to save document metadata in MongoDB: {}",
                    e
                ))
            })?;

        if let Some(ref text) = doc_data.extracted_text {
            if !text.trim().is_empty() {
                let chunks = chunk_text(text, 500, 100);
                let chunks_collection = db.collection::<BsonDocument>("document_chunks");

                for (i, chunk) in chunks.into_iter().enumerate() {
                    let vector = generate_embedding(&chunk).await.unwrap_or_default();
                    let vector_bson =
                        mongodb::bson::to_bson(&vector).unwrap_or(mongodb::bson::Bson::Null);

                    let chunk_doc = doc! {
                        "file_id": &doc_data.file_id,
                        "file_name": &doc_data.file_name,
                        "chunk_index": i as i32,
                        "text": chunk,
                        "embedding": vector_bson,
                        "created_at": chrono::Utc::now().to_rfc3339(),
                    };
                    chunks_collection
                        .insert_one(chunk_doc, None)
                        .await
                        .map_err(|e| {
                            async_graphql::Error::new(format!(
                                "Failed to save document chunk: {}",
                                e
                            ))
                        })?;
                }
            }
        }

        Ok(true)
    }

    pub async fn train_document(
        mongo_client: &mongodb::Client,
        file_name: String,
        content: String,
    ) -> FieldResult<crate::features::chatbot::rest::TrainDocumentResponse> {
        let db = mongo_client.database("civly_chatbot");
        let file_id = uuid::Uuid::new_v4().to_string();

        let doc_collection = db.collection::<BsonDocument>("documents");
        let doc_to_insert = doc! {
            "file_id": &file_id,
            "file_name": &file_name,
            "file_path": &file_name,
            "file_url": format!("upload://{}", file_name),
            "file_size": content.len() as i32,
            "file_type": "text/markdown",
            "extracted_text": &content,
            "created_at": chrono::Utc::now().to_rfc3339(),
        };

        doc_collection
            .insert_one(doc_to_insert, None)
            .await
            .map_err(|e| {
                async_graphql::Error::new(format!("Failed to save document info: {}", e))
            })?;

        let chunks = chunk_text(&content, 500, 100);
        let chunks_collection = db.collection::<BsonDocument>("document_chunks");
        let chunks_count = chunks.len();

        for (i, chunk) in chunks.into_iter().enumerate() {
            let vector = generate_embedding(&chunk).await.unwrap_or_default();
            let vector_bson = mongodb::bson::to_bson(&vector).unwrap_or(mongodb::bson::Bson::Null);

            let chunk_doc = doc! {
                "file_id": &file_id,
                "file_name": &file_name,
                "chunk_index": i as i32,
                "text": chunk,
                "embedding": vector_bson,
                "created_at": chrono::Utc::now().to_rfc3339(),
            };
            chunks_collection
                .insert_one(chunk_doc, None)
                .await
                .map_err(|e| {
                    async_graphql::Error::new(format!("Failed to save document chunk: {}", e))
                })?;
        }

        Ok(crate::features::chatbot::rest::TrainDocumentResponse {
            file_id,
            chunks_count,
        })
    }

    pub async fn chat(
        state: &crate::AppState,
        mongo_client: &mongodb::Client,
        message: String,
    ) -> FieldResult<String> {
        let db = mongo_client.database("civly_chatbot");

        let history_collection = db.collection::<BsonDocument>("chat_history");
        let user_msg_doc = doc! {
            "role": "user",
            "content": &message,
            "created_at": chrono::Utc::now().to_rfc3339(),
        };
        let _ = history_collection.insert_one(user_msg_doc, None).await;

        // --- LOCAL NLP RESPONSE ENGINE ---
        let raw_tokens = tokenize(&message);
        let is_indonesian = detect_is_indonesian(&raw_tokens);
        let lowercase_msg = message.to_lowercase();

        // 0. Database Query Helper Rules
        let asks_about_companies =
            lowercase_msg.contains("company") || lowercase_msg.contains("perusahaan");
        let asks_about_projects =
            lowercase_msg.contains("project") || lowercase_msg.contains("proyek");
        let asks_about_documents_list = lowercase_msg.contains("dokumen apa")
            || lowercase_msg.contains("daftar dokumen")
            || lowercase_msg.contains("list dokumen")
            || lowercase_msg.contains("ada dokumen apa")
            || lowercase_msg.contains("what documents")
            || lowercase_msg.contains("list of documents");

        if asks_about_documents_list {
            let doc_collection = db.collection::<BsonDocument>("documents");
            let mut cursor = doc_collection.find(doc! {}, None).await.map_err(|e| {
                async_graphql::Error::new(format!("Failed to query MongoDB documents: {}", e))
            })?;

            let mut doc_names = Vec::new();
            while cursor
                .advance()
                .await
                .map_err(|e| async_graphql::Error::new(e.to_string()))?
            {
                let doc = cursor
                    .deserialize_current()
                    .map_err(|e| async_graphql::Error::new(e.to_string()))?;
                if let Ok(file_name) = doc.get_str("file_name") {
                    doc_names.push(file_name.to_string());
                }
            }

            let reply = if doc_names.is_empty() {
                if is_indonesian {
                    "Belum ada dokumen yang diunggah ke MongoDB.".to_string()
                } else {
                    "No documents have been uploaded to MongoDB yet.".to_string()
                }
            } else {
                let mut out = if is_indonesian {
                    "Berikut adalah daftar dokumen yang tersedia di MongoDB:\n".to_string()
                } else {
                    "Here are the available documents in MongoDB:\n".to_string()
                };
                for name in doc_names {
                    out.push_str(&format!("- 📄 {}\n", name));
                }
                out
            };

            let assistant_msg_doc = doc! {
                "role": "assistant",
                "content": &reply,
                "created_at": chrono::Utc::now().to_rfc3339(),
            };
            let _ = history_collection.insert_one(assistant_msg_doc, None).await;
            return Ok(reply);
        }

        if asks_about_companies {
            let rows = company::Entity::find()
                .order_by_desc(company::Column::CreatedAt)
                .limit(5)
                .all(&state.db)
                .await;

            let reply = match rows {
                Ok(companies) => {
                    if companies.is_empty() {
                        if is_indonesian {
                            "Belum ada perusahaan/company yang terdaftar di database.".to_string()
                        } else {
                            "There are no companies registered in the database yet.".to_string()
                        }
                    } else {
                        let mut out = if is_indonesian {
                            "Berikut adalah daftar perusahaan yang terdaftar:\n".to_string()
                        } else {
                            "Here are the registered companies:\n".to_string()
                        };
                        for c in companies {
                            let reg_str = c.code.unwrap_or_else(|| "-".to_string());
                            out.push_str(&format!("- **{}** (Code: {})\n", c.name, reg_str));
                        }
                        out
                    }
                }
                Err(e) => {
                    format!("Error querying companies: {}", e)
                }
            };

            let assistant_msg_doc = doc! {
                "role": "assistant",
                "content": &reply,
                "created_at": chrono::Utc::now().to_rfc3339(),
            };
            let _ = history_collection.insert_one(assistant_msg_doc, None).await;
            return Ok(reply);
        }

        if asks_about_projects {
            let rows = procurement::Entity::find()
                .order_by_desc(procurement::Column::CreatedAt)
                .limit(5)
                .all(&state.db)
                .await;

            let reply = match rows {
                Ok(projects) => {
                    if projects.is_empty() {
                        if is_indonesian {
                            "Belum ada proyek/procurement yang terdaftar di database.".to_string()
                        } else {
                            "There are no projects/procurements registered in the database yet."
                                .to_string()
                        }
                    } else {
                        let mut out = if is_indonesian {
                            "Berikut adalah daftar proyek terbaru:\n".to_string()
                        } else {
                            "Here are the latest projects:\n".to_string()
                        };
                        for p in projects {
                            out.push_str(&format!(
                                "- **{}** (Status: {}, Budget: Rp {})\n",
                                p.name, p.status, p.budget
                            ));
                        }
                        out
                    }
                }
                Err(e) => {
                    format!("Error querying projects: {}", e)
                }
            };

            let assistant_msg_doc = doc! {
                "role": "assistant",
                "content": &reply,
                "created_at": chrono::Utc::now().to_rfc3339(),
            };
            let _ = history_collection.insert_one(assistant_msg_doc, None).await;
            return Ok(reply);
        }

        // 1. Rule-based greeting/FAQ mapping
        let is_greeting = lowercase_msg.contains("halo")
            || lowercase_msg.contains("hello")
            || lowercase_msg.contains("hai")
            || lowercase_msg.contains("hi")
            || (lowercase_msg.contains("siapa")
                && (lowercase_msg.contains("kamu")
                    || lowercase_msg.contains("anda")
                    || lowercase_msg.contains("mu")))
            || lowercase_msg.contains("who are you")
            || lowercase_msg.contains("tentang civly")
            || lowercase_msg.contains("what is civly")
            || lowercase_msg.contains("what is your name")
            || lowercase_msg.contains("siapa namamu")
            || lowercase_msg.contains("nama kamu siapa");

        if is_greeting {
            let reply = if is_indonesian {
                let templates = [
                    "Halo! Saya Civly AI, asisten pintar Anda. Ada dokumen yang ingin Anda tanyakan atau data database yang ingin Anda cari?",
                    "Hai! Saya adalah Civly AI. Saya siap membantu Anda menganalisis dokumen dan mencari data proyek atau perusahaan di database. Silakan ajukan pertanyaan!",
                    "Halo, saya Civly AI, asisten virtual platform Civly. Saya bisa membantu membaca dokumen NoSQL Anda atau mencari perusahaan dan proyek di database. Apa yang bisa saya bantu hari ini?",
                    "Saya Civly AI. Saya di sini untuk membantu Anda mengelola dan menelusuri data dokumen serta informasi di database. Silakan tanyakan apa saja!"
                ];
                templates[get_random_index(templates.len())]
            } else {
                let templates = [
                    "Hello! I am Civly AI, your assistant. How can I help you check documents or query database entries today?",
                    "Hi! I'm Civly AI. I can assist you with analyzing documents or searching for companies and projects. What do you need?",
                    "Greetings! I am Civly AI. I'm here to help you retrieve info from uploaded documents or PostgreSQL records. Ask me anything!"
                ];
                templates[get_random_index(templates.len())]
            };

            let assistant_msg_doc = doc! {
                "role": "assistant",
                "content": reply,
                "created_at": chrono::Utc::now().to_rfc3339(),
            };
            let _ = history_collection.insert_one(assistant_msg_doc, None).await;
            return Ok(reply.to_string());
        }

        // 2. Retrieve chunks from MongoDB
        let chunks_collection = db.collection::<BsonDocument>("document_chunks");
        let filter = doc! {};
        let mut cursor = chunks_collection
            .find(filter, None)
            .await
            .map_err(|e| async_graphql::Error::new(format!("Failed to query chunks: {}", e)))?;

        let mut all_chunks = Vec::new();
        while cursor
            .advance()
            .await
            .map_err(|e| async_graphql::Error::new(e.to_string()))?
        {
            let doc = cursor
                .deserialize_current()
                .map_err(|e| async_graphql::Error::new(e.to_string()))?;
            all_chunks.push(doc);
        }

        // 3. Generate query embedding for Dense similarity search
        let query_vector = generate_embedding(&message).await.unwrap_or_default();

        // 4. Score chunks using Dense Cosine Similarity + Jaccard + Normalized Levenshtein
        let mut scored_chunks = Vec::new();
        let query_tokens = tokenize(&message);

        for chunk in &all_chunks {
            let text = chunk.get_str("text").unwrap_or_default();
            let text_tokens = tokenize(text);

            // Jaccard Overlap Score
            let jaccard_score = calculate_jaccard_similarity(&query_tokens, &text_tokens);

            // Fuzzy Normalized Levenshtein score
            let lev_score = calculate_normalized_levenshtein(&query_tokens, &text_tokens);

            // Dense Cosine Similarity score
            let chunk_vector: Vec<f64> = chunk
                .get_array("embedding")
                .map(|arr| arr.iter().filter_map(|b| b.as_f64()).collect())
                .unwrap_or_default();
            let dense_score = vector_cosine_similarity(&query_vector, &chunk_vector);

            // Combine scores using plan's weights: 50% Dense, 30% Jaccard, 20% Levenshtein
            let final_score = 0.5 * dense_score + 0.3 * jaccard_score + 0.2 * lev_score;

            scored_chunks.push((chunk.clone(), final_score));
        }

        // Sort by final score descending
        scored_chunks.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap_or(std::cmp::Ordering::Equal));
        let top_chunks: Vec<_> = scored_chunks
            .into_iter()
            .take(3)
            .filter(|(_, score)| *score > 0.05)
            .collect();

        let response = if top_chunks.is_empty() {
            let is_profile_query = lowercase_msg.contains("kamu")
                || lowercase_msg.contains("anda")
                || lowercase_msg.contains("ai")
                || lowercase_msg.contains("civly")
                || lowercase_msg.contains("siapa")
                || lowercase_msg.contains("bisa")
                || lowercase_msg.contains("apa")
                || lowercase_msg.contains("fitur")
                || lowercase_msg.contains("kemampuan")
                || lowercase_msg.contains("tujuan")
                || lowercase_msg.contains("help")
                || lowercase_msg.contains("bantuan");

            if is_profile_query {
                let initial_chunks: Vec<_> = all_chunks
                    .iter()
                    .filter(|c| {
                        c.get_str("file_id")
                            .map(|id| id == "initial-ai")
                            .unwrap_or(false)
                    })
                    .collect();

                if !initial_chunks.is_empty() {
                    let mut out = if is_indonesian {
                        "Saya adalah Civly AI! Berikut profil dan kemampuan saya:\n\n"
                    } else {
                        "I am Civly AI! Here is my profile and capabilities:\n\n"
                    }
                    .to_string();

                    for chunk in initial_chunks {
                        if let Ok(text) = chunk.get_str("text") {
                            out.push_str(text);
                            out.push_str("\n");
                        }
                    }
                    out.trim().to_string()
                } else {
                    if is_indonesian {
                        "Saya adalah Civly AI, asisten virtual platform Civly. Saya bisa membantu Anda membaca dokumen dan mencari data di database seperti perusahaan dan proyek.".to_string()
                    } else {
                        "I am Civly AI, your virtual assistant. I can help you read documents and search database records such as companies and projects.".to_string()
                    }
                }
            } else {
                if is_indonesian {
                    let templates = [
                        "Maaf ya, saya belum menemukan informasi tersebut di dokumen Anda. Mungkin Anda bisa mencoba pertanyaan lain?",
                        "Informasi yang Anda cari tampaknya tidak ada di dokumen saat ini. Silakan unggah dokumen pendukung baru atau sesuaikan kata kunci Anda.",
                        "Hmm, saya tidak mendeteksi data yang relevan di dokumen. Silakan periksa kembali pertanyaan Anda atau dokumen yang diunggah."
                    ];
                    templates[get_random_index(templates.len())].to_string()
                } else {
                    let templates = [
                        "Sorry, I couldn't find any relevant details in your documents. Try checking your keywords or upload more documents.",
                        "No matching information found in the current documents. Please adjust your query or upload the correct files.",
                        "Hmm, I didn't detect any relevant data in the documents. Please verify your query or the uploaded files."
                    ];
                    templates[get_random_index(templates.len())].to_string()
                }
            }
        } else {
            let mut out = String::new();
            if is_indonesian {
                out.push_str("Berdasarkan penelusuran dokumen Anda, berikut informasi yang saya temukan:\n\n");
            } else {
                out.push_str("Based on your documents, here is what I found:\n\n");
            }

            for (doc, score) in top_chunks {
                if let (Ok(file_name), Ok(text)) = (doc.get_str("file_name"), doc.get_str("text")) {
                    let pct = (score * 100.0).round() as i32;
                    out.push_str(&format!("📄 **{}** `[Relevance: {}%]`:\n", file_name, pct));
                    out.push_str(&format!("\"{}\"\n\n", text.trim()));
                }
            }
            out.trim().to_string()
        };

        // Save reply to history
        let assistant_msg_doc = doc! {
            "role": "assistant",
            "content": &response,
            "created_at": chrono::Utc::now().to_rfc3339(),
        };
        let _ = history_collection.insert_one(assistant_msg_doc, None).await;

        Ok(response)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_levenshtein() {
        assert_eq!(levenshtein("cat", "cat"), 0);
        assert_eq!(levenshtein("cat", "bat"), 1);
        assert_eq!(levenshtein("hello", "helo"), 1);
    }

    #[test]
    fn test_tokenize() {
        let tokens = tokenize("Hello, World! Ini test.");
        assert_eq!(tokens, vec!["hello", "world", "ini", "test"]);
    }

    #[test]
    fn test_detect_is_indonesian() {
        let id_tokens = tokenize("ini adalah dokumen penting");
        assert!(detect_is_indonesian(&id_tokens));

        let en_tokens = tokenize("this is a very important document");
        assert!(!detect_is_indonesian(&en_tokens));
    }

    #[test]
    fn test_vector_cosine_similarity() {
        let a = vec![1.0, 0.0, 1.0];
        let b = vec![1.0, 0.0, 1.0];
        let c = vec![0.0, 1.0, 0.0];
        assert!((vector_cosine_similarity(&a, &b) - 1.0).abs() < 1e-5);
        assert!((vector_cosine_similarity(&a, &c) - 0.0).abs() < 1e-5);
    }
}
