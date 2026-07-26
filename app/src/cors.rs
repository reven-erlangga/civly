use rocket::fairing::{Fairing, Info, Kind};
use rocket::http::{Header, Status};
use rocket::{options, Request, Response};

/// Allowed origins — covers Tauri dev + production (Win/Linux & macOS/iOS)
const ALLOWED_ORIGINS: &[&str] = &[
    "http://localhost:5173",  // Tauri dev (Vite)
    "http://localhost:8080",  // Dev via Caddy
    "http://localhost:8081",  // Alternative dev
    "http://localhost:1420",  // Tauri alternate dev
    "tauri://localhost",      // Tauri prod (macOS/iOS)
    "http://tauri.localhost", // Tauri prod (Windows/Linux/Android)
];

const ALLOWED_METHODS: &str = "GET, POST, DELETE, OPTIONS";
const ALLOWED_HEADERS: &str = "Content-Type, Authorization, Apollo-Require-Preflight, Idempotency-Key, X-Machine-UUID, X-Motherboard-UUID, X-CPU-ID, X-System-UUID, X-Disk-Serial, X-MAC-Address, X-IP, X-App-Version";
const MAX_AGE: &str = "3600";

pub struct CORS;

#[rocket::async_trait]
impl Fairing for CORS {
    fn info(&self) -> Info {
        Info {
            name: "CORS",
            kind: Kind::Response,
        }
    }

    async fn on_response<'r>(&self, request: &'r Request<'_>, response: &mut Response<'r>) {
        let origin = match request.headers().get_one("Origin") {
            Some(o) => o,
            None => return,
        };

        if !ALLOWED_ORIGINS.contains(&origin) {
            return;
        }

        response.set_header(Header::new("Access-Control-Allow-Origin", origin));
        response.set_header(Header::new("Access-Control-Allow-Methods", ALLOWED_METHODS));
        response.set_header(Header::new("Access-Control-Allow-Headers", ALLOWED_HEADERS));
        response.set_header(Header::new("Access-Control-Allow-Credentials", "true"));
        response.set_header(Header::new("Access-Control-Max-Age", MAX_AGE));
        response.set_header(Header::new("Vary", "Origin"));
    }
}

/// OPTIONS handler for /graphql — required for CORS preflight.
#[options("/graphql")]
pub fn cors_preflight_graphql() -> Status {
    Status::NoContent
}

/// Catch-all OPTIONS handler for any other path.
#[options("/<_..>")]
pub fn cors_preflight() -> Status {
    Status::NoContent
}
