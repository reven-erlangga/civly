/// Module-level declarations for the auth submodule.
pub mod guard;
pub mod license;
pub mod mutation;
pub mod service;
pub mod token;
pub mod types;

pub use guard::TokenGuard;
pub use license::AuthenticatedLicense;
pub use mutation::TokenMutation;
pub use service::{refresh_license_token, token_activate_license};
pub use token::AuthBearer;
pub use types::{RefreshTokenRow, TokenResult};

#[cfg(test)]
mod tests;
