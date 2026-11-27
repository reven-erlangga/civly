use serde::Serialize;

#[derive(Debug, Serialize)]
pub struct CommandError(pub String);

impl std::fmt::Display for CommandError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}", self.0)
    }
}

impl From<String> for CommandError {
    fn from(s: String) -> Self {
        CommandError(s)
    }
}

impl From<&str> for CommandError {
    fn from(s: &str) -> Self {
        CommandError(s.to_string())
    }
}

impl From<rusqlite::Error> for CommandError {
    fn from(e: rusqlite::Error) -> Self {
        CommandError(e.to_string())
    }
}

impl From<std::io::Error> for CommandError {
    fn from(e: std::io::Error) -> Self {
        CommandError(e.to_string())
    }
}

impl From<std::sync::PoisonError<std::sync::MutexGuard<'_, rusqlite::Connection>>> for CommandError {
    fn from(e: std::sync::PoisonError<std::sync::MutexGuard<'_, rusqlite::Connection>>) -> Self {
        CommandError(e.to_string())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_command_error_display() {
        let err = CommandError("test error".to_string());
        assert_eq!(format!("{}", err), "test error");
    }

    #[test]
    fn test_command_error_from_string() {
        let err: CommandError = "custom error".to_string().into();
        assert_eq!(err.0, "custom error");
    }

    #[test]
    fn test_command_error_from_str() {
        let err: CommandError = "str error".into();
        assert_eq!(err.0, "str error");
    }

    #[test]
    fn test_command_error_serialize() {
        let err = CommandError("serialize test".to_string());
        let json = serde_json::to_string(&err).unwrap();
        assert_eq!(json, r#""serialize test""#);
    }

    #[test]
    fn test_command_error_empty() {
        let err = CommandError(String::new());
        assert_eq!(format!("{}", err), "");
        assert!(err.0.is_empty());
    }

    #[test]
    fn test_command_error_long_message() {
        let long = "x".repeat(1000);
        let err = CommandError(long.clone());
        assert_eq!(err.0.len(), 1000);
        assert_eq!(err.0, long);
    }
}
