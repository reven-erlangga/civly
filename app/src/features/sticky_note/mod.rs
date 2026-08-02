pub mod types;
pub mod service;
pub mod controller;

#[cfg(test)]
mod tests;

// Keep backward-compatible `model` alias pointing to `types`
pub use types as model;

pub use controller::{StickyNoteQuery, StickyNoteMutation};
pub use types::{CreateStickyNoteInput, StickyNote, UpdateStickyNoteInput};
