pub mod types;
pub mod service;
pub mod controller;
pub mod rest;

pub use controller::{ChatbotQuery, ChatbotMutation};
pub use types::{UploadedDocument, UploadedDocumentInput, ChatMessage};

#[cfg(test)]
mod tests;
