use crate::AppState;
use rocket::request::{FromRequest, Outcome, Request};
use sea_orm::*;

#[derive(Debug, Clone, async_graphql::SimpleObject)]
pub struct AdminUser {
    pub id: uuid::Uuid,
    pub username: String,
    pub client_id: Option<uuid::Uuid>,
    pub role: String,
}

impl AdminUser {
    pub fn is_superadmin(&self) -> bool {
        self.role == "superadmin" || self.client_id.is_none()
    }

    pub fn has_client_access(&self, target_client_id: uuid::Uuid) -> bool {
        self.is_superadmin() || self.client_id == Some(target_client_id)
    }

    /// Default local superadmin (auth removed). All data is accessible.
    pub fn local_superadmin() -> Self {
        AdminUser {
            id: uuid::Uuid::new_v4(),
            username: "local".into(),
            client_id: None,
            role: "superadmin".into(),
        }
    }
}

#[rocket::async_trait]
impl<'r> FromRequest<'r> for AdminUser {
    type Error = &'static str;

    async fn from_request(req: &'r Request<'_>) -> Outcome<Self, Self::Error> {
        // Optional X-Admin-User-Id header for scoping (admin_users table).
        if let Some(id_str) = req.headers().get_one("X-Admin-User-Id") {
            if !id_str.trim().is_empty() {
                if let Ok(user_id) = uuid::Uuid::parse_str(id_str) {
                    if let Some(state) = req.rocket().state::<AppState>() {
                        let backend = state.db.get_database_backend();
                        let stmt = Statement::from_sql_and_values(
                            backend,
                            "SELECT id, username, client_id, role FROM admin_users WHERE id = $1",
                            vec![user_id.into()],
                        );
                        let row = state.db.query_one(stmt).await;

                        if let Ok(Some(row)) = row {
                            return Outcome::Success(AdminUser {
                                id: row.try_get_by_index::<uuid::Uuid>(0).unwrap_or_default(),
                                username: row.try_get_by_index::<String>(1).unwrap_or_default(),
                                client_id: row
                                    .try_get_by_index::<Option<uuid::Uuid>>(2)
                                    .ok()
                                    .flatten(),
                                role: row.try_get_by_index::<String>(3).unwrap_or_default(),
                            });
                        }
                    }
                }
            }
        }

        // Auth removed: default to local superadmin.
        Outcome::Success(AdminUser::local_superadmin())
    }
}
