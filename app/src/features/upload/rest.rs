use crate::services::upload_validator::validate_upload;
use redis::AsyncCommands;
use rocket::http::{ContentType, Status};
use rocket::serde::json::Json;
use rocket::Data as RocketData;
use rocket::Route;
use sea_orm::*;
use serde::Serialize;
use uuid::Uuid;

pub fn routes() -> Vec<Route> {
    routes![upload_file]
}

#[derive(Serialize, serde::Deserialize)]
pub struct UploadResponse {
    pub id: Uuid,
    pub procurement_id: Uuid,
    pub identity: String,
    pub url: String,
}

/// POST /api/upload — multipart form-data
///
/// Fields: `file` (binary), `procurement_id` (UUID string)
///
/// Flow: save to ImageKit → create asset → create procurement_document
#[post("/api/upload", data = "<data>")]
pub async fn upload_file<'r>(
    content_type: &ContentType,
    data: RocketData<'r>,
    state: &rocket::State<crate::AppState>,
    idempotency: crate::idempotency::IdempotencyKey,
) -> Result<Json<UploadResponse>, (Status, String)> {
    let backend = state.db.get_database_backend();

    // Idempotent retries (same Idempotency-Key) return the first response
    // instead of re-uploading the file and duplicating the document.
    let cache_key = idempotency
        .0
        .as_ref()
        .map(|k| format!("idempotency:upload:{}", k));
    if let Some(ref ck) = cache_key {
        if let Ok(mut conn) = state.redis_client.get_multiplexed_tokio_connection().await {
            let cached_val: Result<String, redis::RedisError> = conn.get(ck).await;
            if let Ok(json_str) = cached_val {
                if let Ok(cached) = serde_json::from_str::<UploadResponse>(&json_str) {
                    return Ok(Json(cached));
                }
            }
        }
    }

    let body = data
        .open(rocket::data::ByteUnit::Megabyte(50))
        .into_bytes()
        .await
        .map_err(|e| (Status::InternalServerError, format!("Read error: {}", e)))?
        .into_inner();

    let boundary = content_type
        .params()
        .find(|(k, _)| k == "boundary")
        .map(|(_, v)| v.to_string())
        .ok_or_else(|| (Status::BadRequest, "Missing boundary".into()))?;

    let (procurement_id_str, file_bytes, file_name, mime_type) =
        parse_multipart_bytes(&body, &boundary)?;

    let procurement_id = Uuid::parse_str(&procurement_id_str)
        .map_err(|_| (Status::BadRequest, "Invalid procurement_id".into()))?;

    let exists = {
        let stmt = Statement::from_sql_and_values(
            backend,
            "SELECT EXISTS(SELECT 1 FROM procurements WHERE id = $1 AND deleted_at IS NULL) AS exists",
            vec![procurement_id.into()],
        );
        state
            .db
            .query_one(stmt)
            .await
            .map_err(|e| (Status::InternalServerError, format!("DB error: {}", e)))?
            .and_then(|r| r.try_get_by_index::<bool>(0).ok())
            .unwrap_or(false)
    };

    if !exists {
        return Err((Status::NotFound, "Procurement not found".into()));
    }

    // Validate file type (extension whitelist + magic bytes)
    let validation = validate_upload(&file_name, &file_bytes);
    if !validation.allowed {
        let reason = validation.reason.unwrap_or_else(|| "File type not allowed".into());
        return Err((Status::BadRequest, reason));
    }

    // Upload to ImageKit
    let ik = crate::services::imagekit::ImageKitClient::from_env();
    let ik_resp = ik
        .upload(&file_bytes, &file_name, Some("procurement"))
        .await
        .map_err(|e| {
            (
                Status::InternalServerError,
                format!("ImageKit error: {}", e),
            )
        })?;

    let ik_file_id = ik_resp.file_id.clone();
    let ik_url = ik_resp.url.clone();
    let fname = file_name.clone();
    let mtype = mime_type.clone();

    // Create asset record
    let asset_id = Uuid::new_v4();
    let stmt = Statement::from_sql_and_values(
        backend,
        "INSERT INTO assets (id, name, file_path, file_size, mime_type) VALUES ($1, $2, $3, $4, $5)",
        vec![
            asset_id.into(),
            fname.into(),
            ik_resp.file_path.into(),
            (file_bytes.len() as i64).into(),
            mtype.into(),
        ],
    );
    state
        .db
        .execute(stmt)
        .await
        .map_err(|e| (Status::InternalServerError, format!("Asset error: {}", e)))?;

    // Create procurement_document
    let doc_id = Uuid::new_v4();
    let meta_val = serde_json::json!({
        "file_name": &file_name,
        "file_size": file_bytes.len(),
        "mime_type": &mime_type,
    });

    let stmt = Statement::from_sql_and_values(
        backend,
        "INSERT INTO procurement_documents (id, procurement_id, identity, url, meta) VALUES ($1, $2, $3, $4, $5)",
        vec![
            doc_id.into(),
            procurement_id.into(),
            ik_file_id.clone().into(),
            ik_url.clone().into(),
            meta_val.into(),
        ],
    );
    state.db.execute(stmt).await.map_err(|e| {
        (
            Status::InternalServerError,
            format!("Document error: {}", e),
        )
    })?;

    let response = UploadResponse {
        id: doc_id,
        procurement_id,
        identity: ik_file_id.clone(),
        url: ik_url.clone(),
    };

    if let Some(ref ck) = cache_key {
        if let Ok(mut conn) = state.redis_client.get_multiplexed_tokio_connection().await {
            if let Ok(json_str) = serde_json::to_string(&response) {
                let _: Result<(), redis::RedisError> =
                    conn.set_ex(ck, json_str, 86400).await;
            }
        }
    }

    Ok(Json(response))
}

/// Parse multipart form-data from raw bytes without UTF-8 assumptions.
fn parse_multipart_bytes(
    body: &[u8],
    boundary: &str,
) -> Result<(String, Vec<u8>, String, String), (Status, String)> {
    let boundary_start = format!("--{}\r\n", boundary);
    let boundary_start_b = boundary_start.as_bytes();
    let boundary_end = format!("--{}--", boundary);
    let boundary_end_b = boundary_end.as_bytes();
    let crlfcrlf = b"\r\n\r\n";

    let mut procurement_id = String::new();
    let mut file_data: Vec<u8> = Vec::new();
    let mut file_name = "file".to_string();
    let mut mime_type = "application/octet-stream".to_string();

    // Find each part between boundaries
    let mut pos = 0;
    while let Some(part_start) = find_subseq(body, boundary_start_b, pos) {
        let after_boundary = part_start + boundary_start_b.len();
        // Find the end of this part: next boundary or final boundary
        let part_end = if let Some(next) = find_subseq(body, b"\r\n--", after_boundary) {
            next
        } else {
            body.len()
        };

        let part = &body[after_boundary..part_end];
        if part.is_empty() {
            pos = part_end;
            continue;
        }

        // Find header/body separator (\r\n\r\n)
        if let Some(sep) = find_subseq(part, crlfcrlf, 0) {
            let header_section = &part[..sep];
            let body_section = &part[sep + crlfcrlf.len()..];

            let header_str = std::str::from_utf8(header_section).unwrap_or("");

            if header_str.contains("name=\"procurement_id\"") {
                // procurement_id is always ASCII, safe to parse as string
                procurement_id = std::str::from_utf8(body_section)
                    .unwrap_or("")
                    .trim()
                    .trim_end_matches('\r')
                    .trim_end_matches('\n')
                    .to_string();
            } else if header_str.contains("name=\"file\"") {
                // Extract filename
                if let Some(fs) = header_str.find("filename=\"") {
                    let after_quote = &header_str[fs + 10..];
                    if let Some(fe) = after_quote.find('"') {
                        file_name = after_quote[..fe].to_string();
                    }
                }
                // Extract Content-Type
                for line in header_str.lines() {
                    if line.to_lowercase().starts_with("content-type:") {
                        mime_type = line
                            .trim_start_matches("Content-Type:")
                            .trim_start_matches("content-type:")
                            .trim()
                            .to_string();
                    }
                }
                // File body — strip trailing \r\n
                file_data = body_section.to_vec();
                while file_data.last() == Some(&b'\r') || file_data.last() == Some(&b'\n') {
                    file_data.pop();
                }
            }
        }

        // Check for final boundary
        if find_subseq(body, boundary_end_b, part_start).is_some() {
            break;
        }
        pos = part_end;
    }

    if procurement_id.is_empty() {
        return Err((Status::BadRequest, "Missing procurement_id".into()));
    }

    // Auto-detect MIME from extension
    if mime_type == "application/octet-stream" {
        mime_type = match file_name.rsplit('.').next().unwrap_or("") {
            "pdf" => "application/pdf",
            "png" => "image/png",
            "jpg" | "jpeg" => "image/jpeg",
            "xlsx" => "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "docx" => "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            _ => "application/octet-stream",
        }
        .to_string();
    }

    Ok((procurement_id, file_data, file_name, mime_type))
}

/// Find subsequence in byte slice.
fn find_subseq(haystack: &[u8], needle: &[u8], start: usize) -> Option<usize> {
    if start >= haystack.len() {
        return None;
    }
    haystack[start..]
        .windows(needle.len())
        .position(|w| w == needle)
        .map(|i| i + start)
}

#[cfg(test)]
mod tests {
    use super::{find_subseq, parse_multipart_bytes};

    #[test]
    fn test_find_subseq() {
        let hay = b"hello world";
        assert_eq!(find_subseq(hay, b"world", 0), Some(6));
        assert_eq!(find_subseq(hay, b"hello", 0), Some(0));
        assert_eq!(find_subseq(hay, b"zzz", 0), None);
        assert_eq!(find_subseq(hay, b"lo w", 2), Some(3));
        // start beyond length
        assert_eq!(find_subseq(hay, b"o", 100), None);
    }

    #[test]
    fn test_parse_multipart_bytes_missing_procurement_id() {
        let boundary = "xyz";
        let body = format!(
            "--{b}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"a.png\"\r\n\r\ndata\r\n--{b}--\r\n",
            b = boundary
        );
        let err = parse_multipart_bytes(body.as_bytes(), boundary).unwrap_err();
        assert_eq!(err.0, rocket::http::Status::BadRequest);
        assert!(err.1.contains("procurement_id"));
    }
}
