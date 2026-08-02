use super::types::*;
use crate::entity::ticket;
use crate::features::activation::{ActivationService, Tier};
use crate::services::repository::{paginate_query, PaginationParams};
use crate::AppState;
use async_graphql::Result as FieldResult;
use sea_orm::*;
use uuid::Uuid;

pub struct TicketService;

impl TicketService {
    // ======================== TICKET NUMBER ========================

    pub async fn generate_ticket_number(state: &AppState) -> FieldResult<String> {
        let db_backend = state.db.get_database_backend();
        let stmt = Statement::from_string(
            db_backend,
            "INSERT INTO ticket_number_seq (date_key, last_number)
             VALUES (CURRENT_DATE, 1)
             ON CONFLICT (date_key) DO UPDATE SET last_number = ticket_number_seq.last_number + 1
             RETURNING last_number"
                .to_owned(),
        );
        let row = state.db.query_one(stmt).await?.ok_or_else(|| {
            error!("ticket_number_seq returned no rows");
            async_graphql::Error::new("Failed to generate ticket number")
        })?;

        let last_number: i32 = row.try_get_by_index::<i32>(0).map_err(|e| {
            error!("ticket_number_seq parse error: {:?}", e);
            async_graphql::Error::new("Failed to generate ticket number")
        })?;

        let date_str = chrono::Utc::now().format("%Y%m%d").to_string();
        Ok(format!("TKT-{}-{:04}", date_str, last_number))
    }

    // ======================== FINGERPRINT GATE ========================

    pub async fn require_active_fingerprint(
        state: &AppState,
        fingerprint: Option<&str>,
    ) -> FieldResult<()> {
        let tier = ActivationService::get_tier(state, fingerprint).await;
        if tier != Tier::Subscription {
            return Err(async_graphql::Error::new(
                "Activation Required: only activated devices can perform this action",
            ));
        }
        Ok(())
    }

    // ======================== READ ========================

    pub async fn find_all(state: &AppState) -> FieldResult<Vec<Ticket>> {
        let models = ticket::Entity::find()
            .order_by(ticket::Column::CreatedAt, Order::Desc)
            .all(&state.db)
            .await
            .map_err(|e| {
                error!("Database error: {:?}", e);
                async_graphql::Error::new("Database error")
            })?;
        Ok(models.into_iter().map(Into::into).collect())
    }

    pub async fn find_by_id(state: &AppState, id: Uuid) -> FieldResult<Ticket> {
        let model = ticket::Entity::find_by_id(id)
            .one(&state.db)
            .await
            .map_err(|e| {
                error!("Database error: {:?}", e);
                async_graphql::Error::new("Database error")
            })?
            .ok_or_else(|| async_graphql::Error::new("Ticket not found"))?;
        Ok(model.into())
    }

    pub async fn find_by_ticket_number(state: &AppState, number: &str) -> FieldResult<Ticket> {
        let model = ticket::Entity::find()
            .filter(ticket::Column::TicketNumber.eq(number))
            .one(&state.db)
            .await
            .map_err(|e| {
                error!("Database error: {:?}", e);
                async_graphql::Error::new("Database error")
            })?
            .ok_or_else(|| async_graphql::Error::new("Ticket not found"))?;
        Ok(model.into())
    }

    pub async fn find_paginated(
        state: &AppState,
        params: &PaginationParams,
    ) -> FieldResult<PaginatedTickets> {
        // Uses sqlx internally via the repository module
        let resp = paginate_query::<Ticket, TicketPagination>(&state.db_pool, params)
            .await
            .map_err(|e| {
                error!("Pagination error: {:?}", e);
                async_graphql::Error::new("Internal server error")
            })?;

        Ok(PaginatedTickets {
            data: resp.data,
            page: resp.page,
            limit: resp.limit,
            total: resp.total,
            total_pages: resp.total_pages,
        })
    }

    // ======================== WRITE ========================

    pub async fn create(state: &AppState, input: CreateTicketInput) -> FieldResult<Ticket> {
        let id = Uuid::new_v4();
        let priority = input.priority.unwrap_or_else(|| {
            Self::compute_priority(
                &input.title,
                input.description.as_deref().unwrap_or_default(),
            )
        });
        let status = input.status.unwrap_or(TicketStatus::Open);
        let created_by = input.created_by.unwrap_or_else(|| "anonymous".to_string());
        let attachment_asset_ids = input.attachment_asset_ids.unwrap_or_default();
        let ticket_number = Self::generate_ticket_number(state).await?;

        let model = ticket::ActiveModel {
            id: Set(id),
            ticket_number: Set(Some(ticket_number)),
            title: Set(input.title),
            description: Set(input.description),
            status: Set(status.as_str().to_string()),
            priority: Set(priority.as_str().to_string()),
            company_id: Set(input.company_id),
            attachment_asset_ids: Set(
                serde_json::to_value(&attachment_asset_ids).unwrap_or_default()
            ),
            created_by: Set(created_by),
            created_at: Set(chrono::Utc::now()),
            updated_at: Set(chrono::Utc::now()),
        };
        let saved = model.insert(&state.db).await.map_err(|e| {
            error!("Database error: {:?}", e);
            async_graphql::Error::new("Database error")
        })?;
        Ok(saved.into())
    }

    pub async fn update(
        state: &AppState,
        id: Uuid,
        input: UpdateTicketInput,
    ) -> FieldResult<Ticket> {
        let existing = Self::find_by_id(state, id).await?;

        let title = input.title.unwrap_or(existing.title);
        let description = input.description.or(existing.description);
        let status = input.status.unwrap_or(existing.status);
        let priority = input.priority.unwrap_or(existing.priority);
        let attachment_asset_ids = input
            .attachment_asset_ids
            .unwrap_or(existing.attachment_asset_ids);

        let existing_model = ticket::Entity::find_by_id(id)
            .one(&state.db)
            .await
            .map_err(|e| {
                error!("Database error: {:?}", e);
                async_graphql::Error::new("Database error")
            })?
            .ok_or_else(|| async_graphql::Error::new("Ticket not found"))?;

        let mut active: ticket::ActiveModel = existing_model.into();
        active.title = Set(title);
        active.description = Set(description);
        active.status = Set(status.as_str().to_string());
        active.priority = Set(priority.as_str().to_string());
        active.attachment_asset_ids =
            Set(serde_json::to_value(&attachment_asset_ids).unwrap_or_default());
        active.updated_at = Set(chrono::Utc::now());

        let updated = active.update(&state.db).await.map_err(|e| {
            error!("Database error: {:?}", e);
            async_graphql::Error::new("Database error")
        })?;
        Ok(updated.into())
    }

    pub async fn delete(state: &AppState, id: Uuid) -> FieldResult<bool> {
        let result = ticket::Entity::delete_by_id(id)
            .exec(&state.db)
            .await
            .map_err(|e| {
                error!("Database error: {:?}", e);
                async_graphql::Error::new("Database error")
            })?;

        if result.rows_affected == 0 {
            Err(async_graphql::Error::new("Ticket not found"))
        } else {
            Ok(true)
        }
    }

    // ======================== PRIORITY CLUSTERING ========================

    pub fn compute_priority(title: &str, description: &str) -> TicketPriority {
        let text = format!("{} {}", title.to_lowercase(), description.to_lowercase());

        let critical_keywords = [
            "emergency",
            "critical",
            "down",
            "crash",
            "security",
            "data loss",
            "outage",
            "hacked",
        ];
        let high_keywords = [
            "urgent",
            "important",
            "slow",
            "broken",
            "fail",
            "error",
            "bug",
            "timeout",
            "blocked",
        ];

        let mut score: i32 = 0;

        for kw in &critical_keywords {
            if text.contains(kw) {
                score += 3;
            }
        }
        for kw in &high_keywords {
            if text.contains(kw) {
                score += 1;
            }
        }

        match score {
            s if s >= 5 => TicketPriority::Critical,
            s if s >= 3 => TicketPriority::High,
            s if s >= 1 => TicketPriority::Medium,
            _ => TicketPriority::Low,
        }
    }

    // ======================== ATTACHMENT HELPERS ========================

    pub async fn sync_attachments(
        state: &AppState,
        ticket_id: Uuid,
        asset_ids: Vec<Uuid>,
    ) -> FieldResult<Ticket> {
        Self::find_by_id(state, ticket_id).await?;

        let existing_model = ticket::Entity::find_by_id(ticket_id)
            .one(&state.db)
            .await
            .map_err(|e| {
                error!("Database error: {:?}", e);
                async_graphql::Error::new("Database error")
            })?
            .ok_or_else(|| async_graphql::Error::new("Ticket not found"))?;

        let mut active: ticket::ActiveModel = existing_model.into();
        active.attachment_asset_ids = Set(serde_json::to_value(&asset_ids).unwrap_or_default());
        active.updated_at = Set(chrono::Utc::now());

        let updated = active.update(&state.db).await.map_err(|e| {
            error!("Database error: {:?}", e);
            async_graphql::Error::new("Database error")
        })?;
        Ok(updated.into())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::services::redis::CacheClient;

    fn get_db_url() -> String {
        std::env::var("DATABASE_URL")
            .unwrap_or_else(|_| "postgres://postgres:postgres@localhost:5432/civly".to_string())
    }

    async fn get_test_state() -> Option<AppState> {
        let db = sea_orm::Database::connect(&get_db_url()).await.ok()?;
        let redis_client = redis::Client::open("redis://127.0.0.1:6379").ok()?;
        let cache = CacheClient::from_env();
        let db_pool = sqlx::postgres::PgPoolOptions::new()
            .max_connections(1)
            .connect(&get_db_url())
            .await
            .ok()?;
        let mongo_client = mongodb::Client::with_uri_str("mongodb://localhost:27017")
            .await
            .ok()?;
        Some(AppState {
            redis_client,
            cache,
            db,
            db_pool,
            mongo_client,
        })
    }

    #[rocket::async_test]
    async fn test_ticket_e2e_create_update_delete() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        let input = CreateTicketInput {
            title: "E2E Test Ticket - Server Down".to_string(),
            description: Some("Production server is down. Critical issue.".to_string()),
            status: None,
            priority: None,
            company_id: None,
            attachment_asset_ids: None,
            created_by: Some("e2e-tester".to_string()),
        };

        let created = TicketService::create(&state, input)
            .await
            .expect("CREATE should succeed");
        assert_eq!(&created.title, "E2E Test Ticket - Server Down");
        assert_eq!(created.priority, TicketPriority::Critical);
        assert_eq!(&created.created_by, "e2e-tester");
        assert!(created.ticket_number.is_some());
        eprintln!("CREATED ticket id={} number={:?}", created.id, created.ticket_number);

        let fetched = TicketService::find_by_id(&state, created.id)
            .await
            .expect("READ should succeed");
        assert_eq!(fetched.id, created.id);

        let update_input = UpdateTicketInput {
            title: Some("E2E Test Ticket - Server Restored".to_string()),
            description: Some("Issue resolved. Server back online.".to_string()),
            status: Some(TicketStatus::Resolved),
            priority: None,
            attachment_asset_ids: None,
        };

        let updated = TicketService::update(&state, created.id, update_input)
            .await
            .expect("UPDATE should succeed");
        assert_eq!(&updated.title, "E2E Test Ticket - Server Restored");
        assert_eq!(updated.status, TicketStatus::Resolved);
        eprintln!("UPDATED ticket id={}", updated.id);

        let deleted = TicketService::delete(&state, created.id)
            .await
            .expect("DELETE should succeed");
        assert!(deleted);

        let after_delete = TicketService::find_by_id(&state, created.id).await;
        assert!(after_delete.is_err());
        eprintln!("DELETED ticket id={} — verified gone", created.id);

        eprintln!("PASS: test_ticket_e2e_create_update_delete");
    }
}
