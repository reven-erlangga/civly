//! Tests for the identifier feature.
//!
//! `service.rs` already unit-tests `censor_value`. This file covers
//! `IdentifierService::sync_identifier_field`, which has three write branches
//! (insert / update / delete) plus two no-op cases, and verifies what actually
//! lands in the `identifiers` table for each one.

#[cfg(test)]
mod tests {
    use crate::features::identifier::service::IdentifierService;
    use crate::features::identifier::types::IdentifierType;
    use crate::test_helpers::*;
    use crate::AppState;
    use sea_orm::*;

    async fn admin_state() -> Option<AppState> {
        let state = get_test_state().await?;
        run_test_migrations(&state).await;
        Some(state)
    }

    /// Raw row read — the feature intentionally has no SeaORM entity, so tests
    /// speak SQL like the service does.
    async fn fetch_row(state: &AppState, id: uuid::Uuid) -> Option<(String, Option<String>, String)> {
        let backend = state.db.get_database_backend();
        let res = state
            .db
            .query_one(
                Statement::from_sql_and_values(
                    backend,
                    "SELECT censored, encrypted, type::text AS type FROM identifiers WHERE id = $1",
                    [id.into()],
                ),
            )
            .await
            .expect("query identifiers");
        res.map(|r| {
            let get = |idx: usize| -> Option<String> {
                r.try_get_by::<String, usize>(idx).ok()
            };
            (
                get(0).unwrap_or_default(),
                get(1),
                get(2).unwrap_or_default(),
            )
        })
    }

    async fn count_rows(state: &AppState) -> i64 {
        let backend = state.db.get_database_backend();
        let res = state
            .db
            .query_one(Statement::from_string(
                backend,
                "SELECT count(*)::bigint FROM identifiers",
            ))
            .await
            .expect("count identifiers")
            .expect("count returned a row");
        res.try_get_by::<i64, usize>(0).unwrap_or_default()
    }

    // ── Branch 1: insert a new identifier ───────────────────────────────────

    #[rocket::async_test]
    async fn test_sync_identifier_inserts_when_no_existing_row() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        let before = count_rows(&state).await;

        let id = IdentifierService::sync_identifier_field(
            &state,
            None,
            Some("1234567890123456"),
            IdentifierType::NationalIdentity,
        )
        .await
        .expect("insert should succeed")
        .expect("a new identifier id must be returned");

        assert_eq!(count_rows(&state).await, before + 1);

        let (censored, encrypted, type_label) = fetch_row(&state, id)
            .await
            .expect("row should exist after insert");
        assert_eq!(censored, "1234********3456", "value must be stored censored");
        assert_eq!(encrypted, None, "encrypted stays NULL (not implemented)");
        assert_eq!(type_label, "national_identity");
    }

    #[rocket::async_test]
    async fn test_sync_identifier_maps_employee_identity_type() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        let id = IdentifierService::sync_identifier_field(
            &state,
            None,
            Some("EMP-99-1234"),
            IdentifierType::EmployeeIdentity,
        )
        .await
        .expect("insert should succeed")
        .expect("id returned");

        let (_, _, type_label) = fetch_row(&state, id).await.expect("row exists");
        assert_eq!(
            type_label, "employee_identity",
            "EmployeeIdentity must map to the employee_identity enum label"
        );
    }

    // ── Branch 2: update an existing identifier ─────────────────────────────

    #[rocket::async_test]
    async fn test_sync_identifier_updates_in_place() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        let id = IdentifierService::sync_identifier_field(
            &state,
            None,
            Some("1111111111111111"),
            IdentifierType::NationalIdentity,
        )
        .await
        .expect("insert")
        .expect("id");
        let before = count_rows(&state).await;

        let same_id = IdentifierService::sync_identifier_field(
            &state,
            Some(id),
            Some("2222222222222222"),
            IdentifierType::NationalIdentity,
        )
        .await
        .expect("update should succeed")
        .expect("id returned");

        assert_eq!(same_id, id, "update must return the same id");
        assert_eq!(count_rows(&state).await, before, "update must not insert");
        let (censored, _, _) = fetch_row(&state, id).await.expect("row exists");
        assert_eq!(censored, "2222********2222");
    }

    #[rocket::async_test]
    async fn test_sync_identifier_update_can_change_type() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        let id = IdentifierService::sync_identifier_field(
            &state,
            None,
            Some("1234567890123456"),
            IdentifierType::NationalIdentity,
        )
        .await
        .expect("insert")
        .expect("id");

        IdentifierService::sync_identifier_field(
            &state,
            Some(id),
            Some("1234567890123456"),
            IdentifierType::EmployeeIdentity,
        )
        .await
        .expect("update type");

        let (_, _, type_label) = fetch_row(&state, id).await.expect("row exists");
        assert_eq!(type_label, "employee_identity");
    }

    // ── Branch 3: delete ────────────────────────────────────────────────────

    #[rocket::async_test]
    async fn test_sync_identifier_deletes_when_value_cleared() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        let id = IdentifierService::sync_identifier_field(
            &state,
            None,
            Some("1234567890123456"),
            IdentifierType::NationalIdentity,
        )
        .await
        .expect("insert")
        .expect("id");
        assert!(fetch_row(&state, id).await.is_some());

        let result = IdentifierService::sync_identifier_field(
            &state,
            Some(id),
            None,
            IdentifierType::NationalIdentity,
        )
        .await
        .expect("delete should succeed");

        assert_eq!(result, None, "a cleared value returns None");
        assert!(
            fetch_row(&state, id).await.is_none(),
            "row must be deleted"
        );
    }

    #[rocket::async_test]
    async fn test_sync_identifier_deletes_on_whitespace_only_value() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        let id = IdentifierService::sync_identifier_field(
            &state,
            None,
            Some("1234567890123456"),
            IdentifierType::NationalIdentity,
        )
        .await
        .expect("insert")
        .expect("id");

        let result = IdentifierService::sync_identifier_field(
            &state,
            Some(id),
            Some("   \t  "),
            IdentifierType::NationalIdentity,
        )
        .await
        .expect("whitespace delete should succeed");

        assert_eq!(result, None, "blank value behaves like None");
        assert!(fetch_row(&state, id).await.is_none());
    }

    // ── No-op branches ──────────────────────────────────────────────────────

    #[rocket::async_test]
    async fn test_sync_identifier_noop_when_absent_and_blank() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        let before = count_rows(&state).await;

        let result = IdentifierService::sync_identifier_field(
            &state,
            None,
            None,
            IdentifierType::NationalIdentity,
        )
        .await
        .expect("None/None must not error");
        assert_eq!(result, None);

        let result = IdentifierService::sync_identifier_field(
            &state,
            None,
            Some("  "),
            IdentifierType::NationalIdentity,
        )
        .await
        .expect("None/blank must not error");
        assert_eq!(result, None);

        assert_eq!(
            count_rows(&state).await,
            before,
            "no-op branches must not touch the table"
        );
    }

    #[rocket::async_test]
    async fn test_sync_identifier_deleting_unknown_id_is_tolerated() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        let result = IdentifierService::sync_identifier_field(
            &state,
            Some(uuid::Uuid::new_v4()),
            None,
            IdentifierType::NationalIdentity,
        )
        .await
        .expect("deleting a non-existent row must not error");
        assert_eq!(result, None);
    }

    // ── Unit: censor_value edge cases ───────────────────────────────────────

    #[test]
    fn test_censor_value_strips_separators_before_masking() {
        assert_eq!(
            IdentifierService::censor_value("1234-5678-9012-3456"),
            "1234********3456",
            "hyphens must be stripped before slicing"
        );
        assert_eq!(
            IdentifierService::censor_value("1234 5678 9012 3456"),
            "1234********3456",
            "spaces must be stripped before slicing"
        );
    }

    #[test]
    fn test_censor_value_never_leaks_the_full_value() {
        let secret = "1234567890123456";
        let masked = IdentifierService::censor_value(secret);
        assert_ne!(masked, secret);
        assert!(masked.contains('*'), "masked output must contain asterisks");
    }

    #[test]
    fn test_censor_value_handles_empty_and_short_input() {
        // NOTE: empty input yields a single "*" rather than "", because the
        // fallback branch uses `"*".repeat(clean.len().max(1))`. Documented here
        // as the current contract so a future change is a deliberate one.
        assert_eq!(IdentifierService::censor_value(""), "*");
        assert_eq!(IdentifierService::censor_value("12345"), "12********45");
        assert_eq!(IdentifierService::censor_value("1234"), "****");
        assert_eq!(IdentifierService::censor_value("123"), "***");
        assert_eq!(IdentifierService::censor_value("12"), "**");
        assert_eq!(IdentifierService::censor_value("1"), "*");
    }

    #[test]
    fn test_censor_value_boundary_around_the_eight_char_split() {
        // >8 uses the 4+4 reveal, 5..=8 uses the 2+2 reveal.
        assert_eq!(IdentifierService::censor_value("123456789"), "1234********6789");
        assert_eq!(IdentifierService::censor_value("12345678"), "12********78");
    }
}