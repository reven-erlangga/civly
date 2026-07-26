use rocket::serde::json::Json;
use rocket::State;
use crate::AppState;
use crate::features::activation::rest::ClientManagementAuth;
use crate::features::ticket::rest::ApiResponse;
use crate::features::chatbot::service::ChatbotService;

#[derive(serde::Deserialize)]
pub struct TrainDocumentInput {
    pub file_name: String,
    pub content: String,
}

#[derive(serde::Serialize)]
pub struct TrainDocumentResponse {
    pub file_id: String,
    pub chunks_count: usize,
}

fn ok<T: serde::Serialize>(data: T) -> Json<ApiResponse<T>> {
    Json(ApiResponse { success: true, data: Some(data), error: None })
}

fn err<T: serde::Serialize>(msg: &str) -> Json<ApiResponse<T>> {
    Json(ApiResponse { success: false, data: None, error: Some(msg.to_string()) })
}

/// `POST /api/chatbot/train`
#[post("/api/chatbot/train", data = "<body>")]
pub async fn rest_train_document(
    state: &State<AppState>,
    _auth: ClientManagementAuth,
    body: Json<TrainDocumentInput>,
) -> Json<ApiResponse<TrainDocumentResponse>> {
    let input = body.into_inner();
    
    if input.file_name.trim().is_empty() || input.content.trim().is_empty() {
        return err("File name and content must not be empty");
    }

    match ChatbotService::train_document(&state.mongo_client, input.file_name, input.content).await {
        Ok(res) => ok(res),
        Err(e) => err(&e.message),
    }
}

pub fn routes() -> Vec<rocket::Route> {
    routes![
        rest_train_document,
    ]
}
