use async_graphql::Result as FieldResult;
use sea_orm::*;

use crate::AppState;

use super::types::*;

pub struct ActivationService;

// All columns selected everywhere — DRY via const.
const LK_COLS: &str = "id, code, status, pc_name, licensee_name, notes, device_fingerprint, \
    first_seen_at, last_seen_at, last_ip, last_app_version, \
    issued_at, expires_at, last_used_at, created_at, updated_at, deleted_at";

fn row_to_license_key(row: &sea_orm::QueryResult) -> Option<LicenseKey> {
    Some(LicenseKey {
        id: row.try_get_by_index::<uuid::Uuid>(0).ok()?,
        code: row.try_get_by_index::<String>(1).ok()?,
        status: row.try_get_by_index::<String>(2).ok()?,
        pc_name: row.try_get_by_index::<Option<String>>(3).ok()?,
        licensee_name: row.try_get_by_index::<Option<String>>(4).ok()?,
        notes: row.try_get_by_index::<Option<String>>(5).ok()?,
        device_fingerprint: row.try_get_by_index::<Option<String>>(6).ok()?,
        first_seen_at: row
            .try_get_by_index::<Option<chrono::DateTime<chrono::Utc>>>(7)
            .ok()?,
        last_seen_at: row
            .try_get_by_index::<Option<chrono::DateTime<chrono::Utc>>>(8)
            .ok()?,
        last_ip: row.try_get_by_index::<Option<String>>(9).ok()?,
        last_app_version: row.try_get_by_index::<Option<String>>(10).ok()?,
        issued_at: row
            .try_get_by_index::<Option<chrono::DateTime<chrono::Utc>>>(11)
            .ok()?,
        expires_at: row
            .try_get_by_index::<Option<chrono::DateTime<chrono::Utc>>>(12)
            .ok()?,
        last_used_at: row
            .try_get_by_index::<Option<chrono::DateTime<chrono::Utc>>>(13)
            .ok()?,
        created_at: row
            .try_get_by_index::<Option<chrono::DateTime<chrono::Utc>>>(14)
            .ok()?,
        updated_at: row
            .try_get_by_index::<Option<chrono::DateTime<chrono::Utc>>>(15)
            .ok()?,
        deleted_at: row
            .try_get_by_index::<Option<chrono::DateTime<chrono::Utc>>>(16)
            .ok()?,
    })
}

impl ActivationService {
    pub fn generate_key_code() -> String {
        let raw = uuid::Uuid::new_v4().simple().to_string().to_uppercase();
        raw[0..16].to_string()
    }

    /// Admin generates a license key for a specific PC + user.
    pub async fn create_license_key(
        state: &AppState,
        input: CreateLicenseKeyInput,
    ) -> FieldResult<LicenseKey> {
        let id = uuid::Uuid::new_v4();
        let code = Self::generate_key_code();

        let backend = state.db.get_database_backend();
        let stmt = Statement::from_sql_and_values(
            backend,
            &format!(
                "INSERT INTO license_keys (id, code, status, pc_name, licensee_name, notes, expires_at)
                 VALUES ($1, $2, 'active', $3, $4, $5, $6)
                 RETURNING {LK_COLS}"
            ),
            vec![
                id.into(),
                code.into(),
                input.pc_name.into(),
                input.licensee_name.into(),
                input.notes.into(),
                input.expires_at.into(),
            ],
        );
        let result = state
            .db
            .query_one(stmt)
            .await?
            .ok_or_else(|| async_graphql::Error::new("Insert returned no rows"))?;
        row_to_license_key(&result)
            .ok_or_else(|| async_graphql::Error::new("Failed to map LicenseKey row"))
    }

    /// Revoke a license key (soft).
    pub async fn revoke_license_key(state: &AppState, id: uuid::Uuid) -> FieldResult<LicenseKey> {
        let backend = state.db.get_database_backend();
        let stmt = Statement::from_sql_and_values(
            backend,
            &format!(
                "UPDATE license_keys SET status = 'revoked', updated_at = NOW()
                 WHERE id = $1 AND deleted_at IS NULL
                 RETURNING {LK_COLS}"
            ),
            vec![id.into()],
        );
        let result = state
            .db
            .query_one(stmt)
            .await?
            .ok_or_else(|| async_graphql::Error::new("License key not found"))?;
        row_to_license_key(&result)
            .ok_or_else(|| async_graphql::Error::new("Failed to map LicenseKey row"))
    }

    /// Unbind device from a license key — clears fingerprint + tracking.
    pub async fn unbind_license_key(state: &AppState, id: uuid::Uuid) -> FieldResult<LicenseKey> {
        let backend = state.db.get_database_backend();
        let stmt = Statement::from_sql_and_values(
            backend,
            &format!(
                "UPDATE license_keys
                 SET device_fingerprint = NULL, first_seen_at = NULL, last_seen_at = NULL,
                     last_ip = NULL, last_app_version = NULL, issued_at = NULL,
                     last_used_at = NULL, updated_at = NOW()
                 WHERE id = $1 AND deleted_at IS NULL
                 RETURNING {LK_COLS}"
            ),
            vec![id.into()],
        );
        let result = state
            .db
            .query_one(stmt)
            .await?
            .ok_or_else(|| async_graphql::Error::new("License key not found"))?;
        row_to_license_key(&result)
            .ok_or_else(|| async_graphql::Error::new("Failed to map LicenseKey row"))
    }

    /// Client activates the license. Fills device_fingerprint on first call.
    /// Subsequent calls from same fingerprint just update tracking fields.
    pub async fn activate_license(
        state: &AppState,
        code: String,
        device_fingerprint: String,
        app_version: String,
        ip: Option<String>,
    ) -> FieldResult<ActivationResult> {
        let code_clean = code.trim().to_uppercase();
        let backend = state.db.get_database_backend();

        let lk_opt = {
            let stmt = Statement::from_sql_and_values(
                backend,
                &format!(
                    "SELECT {LK_COLS} FROM license_keys WHERE code = $1 AND deleted_at IS NULL"
                ),
                vec![code_clean.into()],
            );
            state.db.query_one(stmt).await?
        };

        let lk = match lk_opt.and_then(|r| row_to_license_key(&r)) {
            Some(l) => l,
            None => {
                return Ok(ActivationResult {
                    status: "failed".into(),
                    error_code: Some("invalid_license_key".into()),
                    license: None,
                });
            }
        };

        if lk.status == "revoked" {
            return Ok(ActivationResult {
                status: "failed".into(),
                error_code: Some("key_revoked".into()),
                license: Some(lk),
            });
        }

        if let Some(exp) = lk.expires_at {
            if exp < chrono::Utc::now() {
                let stmt = Statement::from_sql_and_values(
                    backend,
                    &format!(
                        "UPDATE license_keys SET status = 'expired', updated_at = NOW() WHERE id = $1
                         RETURNING {LK_COLS}"
                    ),
                    vec![lk.id.into()],
                );
                let expired_lk = state
                    .db
                    .query_one(stmt)
                    .await?
                    .and_then(|r| row_to_license_key(&r))
                    .unwrap_or(lk.clone());

                return Ok(ActivationResult {
                    status: "failed".into(),
                    error_code: Some("key_expired".into()),
                    license: Some(expired_lk),
                });
            }
        }

        match lk.device_fingerprint.as_deref() {
            Some(bound_fp) if bound_fp == device_fingerprint => {
                // Same device — update tracking
                let stmt = Statement::from_sql_and_values(
                    backend,
                    &format!(
                        "UPDATE license_keys
                         SET last_used_at = NOW(), last_seen_at = NOW(), last_ip = $1, last_app_version = $2, updated_at = NOW()
                         WHERE id = $3
                         RETURNING {LK_COLS}"
                    ),
                    vec![ip.into(), app_version.into(), lk.id.into()],
                );
                let updated = state
                    .db
                    .query_one(stmt)
                    .await?
                    .and_then(|r| row_to_license_key(&r))
                    .unwrap_or(lk);

                Ok(ActivationResult {
                    status: "success".into(),
                    error_code: None,
                    license: Some(updated),
                })
            }
            Some(_) => {
                // Different device — reject
                Ok(ActivationResult {
                    status: "failed".into(),
                    error_code: Some("key_already_bound".into()),
                    license: Some(lk),
                })
            }
            None => {
                // First activation — bind device
                let stmt = Statement::from_sql_and_values(
                    backend,
                    &format!(
                        "UPDATE license_keys
                         SET device_fingerprint = $1, first_seen_at = NOW(), last_seen_at = NOW(),
                             last_ip = $2, last_app_version = $3,
                             issued_at = COALESCE(issued_at, NOW()), last_used_at = NOW(), updated_at = NOW()
                         WHERE id = $4
                         RETURNING {LK_COLS}"
                    ),
                    vec![
                        device_fingerprint.into(),
                        ip.into(),
                        app_version.into(),
                        lk.id.into(),
                    ],
                );
                let updated = state
                    .db
                    .query_one(stmt)
                    .await?
                    .and_then(|r| row_to_license_key(&r))
                    .unwrap_or(lk);

                Ok(ActivationResult {
                    status: "success".into(),
                    error_code: None,
                    license: Some(updated),
                })
            }
        }
    }

    /// Heartbeat — client proves it's still alive. Must match bound fingerprint.
    pub async fn heartbeat_license(
        state: &AppState,
        code: String,
        device_fingerprint: String,
        app_version: String,
        ip: Option<String>,
    ) -> FieldResult<HeartbeatResult> {
        let code_clean = code.trim().to_uppercase();
        let backend = state.db.get_database_backend();

        let lk_opt = {
            let stmt = Statement::from_sql_and_values(
                backend,
                &format!(
                    "SELECT {LK_COLS} FROM license_keys WHERE code = $1 AND deleted_at IS NULL"
                ),
                vec![code_clean.into()],
            );
            state.db.query_one(stmt).await?
        };

        let lk = match lk_opt.and_then(|r| row_to_license_key(&r)) {
            Some(l) => l,
            None => {
                return Ok(HeartbeatResult {
                    status: "failed".into(),
                    error_code: Some("invalid_license_key".into()),
                });
            }
        };

        if lk.status == "revoked" {
            return Ok(HeartbeatResult {
                status: "failed".into(),
                error_code: Some("key_revoked".into()),
            });
        }

        if let Some(exp) = lk.expires_at {
            if exp < chrono::Utc::now() {
                let stmt = Statement::from_sql_and_values(
                    backend,
                    "UPDATE license_keys SET status = 'expired', updated_at = NOW() WHERE id = $1",
                    vec![lk.id.into()],
                );
                state.db.execute(stmt).await?;
                return Ok(HeartbeatResult {
                    status: "failed".into(),
                    error_code: Some("key_expired".into()),
                });
            }
        }

        match lk.device_fingerprint.as_deref() {
            Some(bound_fp) if bound_fp == device_fingerprint => {
                let stmt = Statement::from_sql_and_values(
                    backend,
                    "UPDATE license_keys SET last_used_at = NOW(), last_seen_at = NOW(), last_ip = $1, last_app_version = $2 WHERE id = $3",
                    vec![ip.into(), app_version.into(), lk.id.into()],
                );
                state.db.execute(stmt).await?;

                Ok(HeartbeatResult {
                    status: "success".into(),
                    error_code: None,
                })
            }
            Some(_) => Ok(HeartbeatResult {
                status: "failed".into(),
                error_code: Some("key_already_bound".into()),
            }),
            None => Ok(HeartbeatResult {
                status: "failed".into(),
                error_code: Some("device_not_registered".into()),
            }),
        }
    }

    /// List all active license keys.
    pub async fn find_all_keys(state: &AppState) -> FieldResult<Vec<LicenseKey>> {
        let backend = state.db.get_database_backend();
        let stmt = Statement::from_sql_and_values(
            backend,
            &format!("SELECT {LK_COLS} FROM license_keys WHERE deleted_at IS NULL ORDER BY created_at DESC"),
            vec![],
        );
        let results = state.db.query_all(stmt).await?;
        Ok(results
            .iter()
            .filter_map(|r| row_to_license_key(r))
            .collect())
    }

    pub async fn find_key_by_id(state: &AppState, id: uuid::Uuid) -> FieldResult<LicenseKey> {
        let backend = state.db.get_database_backend();
        let stmt = Statement::from_sql_and_values(
            backend,
            &format!("SELECT {LK_COLS} FROM license_keys WHERE id = $1 AND deleted_at IS NULL"),
            vec![id.into()],
        );
        let result = state
            .db
            .query_one(stmt)
            .await?
            .ok_or_else(|| async_graphql::Error::new("License key not found"))?;
        row_to_license_key(&result)
            .ok_or_else(|| async_graphql::Error::new("Failed to map LicenseKey row"))
    }

    /// Determine tier: Subscription if any active, non-expired key with a bound device exists.
    pub async fn get_tier(state: &AppState, fingerprint: Option<&str>) -> Tier {
        let backend = state.db.get_database_backend();
        let exists = match fingerprint {
            Some(fp) => {
                let stmt = Statement::from_sql_and_values(
                    backend,
                    "SELECT EXISTS(
                            SELECT 1 FROM license_keys
                            WHERE device_fingerprint = $1
                              AND status = 'active'
                              AND (expires_at IS NULL OR expires_at > NOW())
                              AND deleted_at IS NULL
                         ) AS exists",
                    vec![fp.into()],
                );
                state
                    .db
                    .query_one(stmt)
                    .await
                    .ok()
                    .flatten()
                    .map(|r| r.try_get_by_index::<bool>(0).ok().unwrap_or(false))
                    .unwrap_or(false)
            }
            None => {
                let stmt = Statement::from_sql_and_values(
                    backend,
                    "SELECT EXISTS(
                            SELECT 1 FROM license_keys
                            WHERE status = 'active'
                              AND (expires_at IS NULL OR expires_at > NOW())
                              AND deleted_at IS NULL
                         ) AS exists",
                    vec![],
                );
                state
                    .db
                    .query_one(stmt)
                    .await
                    .ok()
                    .flatten()
                    .map(|r| r.try_get_by_index::<bool>(0).ok().unwrap_or(false))
                    .unwrap_or(false)
            }
        };

        if exists {
            Tier::Subscription
        } else {
            Tier::Basic
        }
    }
}
