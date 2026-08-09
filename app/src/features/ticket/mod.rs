pub mod types;
pub mod service;
pub mod controller;
pub mod rest;

#[cfg(test)]
mod tests;

// Keep backward-compatible `model` alias pointing to `types`
pub use types as model;

pub use controller::{TicketQuery, TicketMutation};
pub use types::{Ticket, CreateTicketInput, UpdateTicketInput, TicketStatus, TicketPriority, HasAttachments};
