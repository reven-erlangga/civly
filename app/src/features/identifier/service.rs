use super::types::IdentifierType;
use crate::AppState;
use sea_orm::*;

pub struct IdentifierService;

pub trait Identifiable {
    fn national_identity(&self) -> (Option<&str>, Option<uuid::Uuid>);
    fn employee_identity(&self) -> (Option<&str>, Option<uuid::Uuid>);
}

impl IdentifierService {
    pub fn censor_value(value: &str) -> String {
        let clean: String = value
            .chars()
            .filter(|c| !c.is_whitespace() && *c != '-')
            .collect();
        if clean.len() > 8 {
            let first4 = &clean[..4];
            let last4 = &clean[clean.len() - 4..];
            format!("{}********{}", first4, last4)
        } else if clean.len() > 4 {
            let first2 = &clean[..2];
            let last2 = &clean[clean.len() - 2..];
            format!("{}********{}", first2, last2)
        } else {
            "*".repeat(clean.len().max(1))
        }
    }

    /// Convert IdentifierType to its postgres enum label (snake_case).
    fn ident_type_label(t: IdentifierType) -> &'static str {
        match t {
            IdentifierType::NationalIdentity => "national_identity",
            IdentifierType::EmployeeIdentity => "employee_identity",
        }
    }

    pub async fn sync_identifier_field(
        state: &AppState,
        existing_id: Option<uuid::Uuid>,
        new_value: Option<&str>,
        ident_type: IdentifierType,
    ) -> Result<Option<uuid::Uuid>, sea_orm::DbErr> {
        let db = &state.db;
        let type_label = Self::ident_type_label(ident_type);
        match (existing_id, new_value) {
            (None, Some(val)) if !val.trim().is_empty() => {
                let id = uuid::Uuid::new_v4();
                let censored = Self::censor_value(val);
                let stmt = sea_orm::Statement::from_sql_and_values(
                    sea_orm::DatabaseBackend::Postgres,
                    r#"INSERT INTO identifiers (id, censored, encrypted, type) VALUES ($1, $2, NULL, $3::identifier_type)"#,
                    vec![id.into(), censored.into(), type_label.into()],
                );
                db.execute(stmt).await?;
                Ok(Some(id))
            }
            (Some(id), Some(val)) if !val.trim().is_empty() => {
                let censored = Self::censor_value(val);
                let stmt = sea_orm::Statement::from_sql_and_values(
                    sea_orm::DatabaseBackend::Postgres,
                    r#"UPDATE identifiers SET censored = $1, type = $2::identifier_type WHERE id = $3"#,
                    vec![censored.into(), type_label.into(), id.into()],
                );
                db.execute(stmt).await?;
                Ok(Some(id))
            }
            (Some(id), val) if val.is_none() || val.unwrap().trim().is_empty() => {
                let stmt = sea_orm::Statement::from_sql_and_values(
                    sea_orm::DatabaseBackend::Postgres,
                    r#"DELETE FROM identifiers WHERE id = $1"#,
                    vec![id.into()],
                );
                db.execute(stmt).await?;
                Ok(None)
            }
            _ => Ok(None),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_censor_identifier() {
        assert_eq!(
            IdentifierService::censor_value("1234567890123456"),
            "1234********3456"
        );
        assert_eq!(IdentifierService::censor_value("12345"), "12********45");
        assert_eq!(IdentifierService::censor_value("12"), "**");
    }
}
