use crate::services::repository::Paginable;
use rocket::serde::{Deserialize, Serialize};

// ======================== ENUMS ========================

#[derive(
    Serialize, Deserialize, Copy, Clone, Debug, sqlx::Type, PartialEq, Eq, async_graphql::Enum,
)]
#[serde(crate = "rocket::serde", rename_all = "snake_case")]
#[sqlx(type_name = "ticket_status", rename_all = "snake_case")]
pub enum TicketStatus {
    Open,
    InProgress,
    Resolved,
    Closed,
}

impl TicketStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            TicketStatus::Open => "open",
            TicketStatus::InProgress => "in_progress",
            TicketStatus::Resolved => "resolved",
            TicketStatus::Closed => "closed",
        }
    }

    pub fn from_str(s: &str) -> Result<Self, String> {
        match s {
            "open" => Ok(TicketStatus::Open),
            "in_progress" => Ok(TicketStatus::InProgress),
            "resolved" => Ok(TicketStatus::Resolved),
            "closed" => Ok(TicketStatus::Closed),
            _ => Err(format!("Invalid ticket status: {}", s)),
        }
    }
}

impl From<crate::entity::enums::TicketStatusEnum> for TicketStatus {
    fn from(e: crate::entity::enums::TicketStatusEnum) -> Self {
        match e {
            crate::entity::enums::TicketStatusEnum::Open => TicketStatus::Open,
            crate::entity::enums::TicketStatusEnum::InProgress => TicketStatus::InProgress,
            crate::entity::enums::TicketStatusEnum::Resolved => TicketStatus::Resolved,
            crate::entity::enums::TicketStatusEnum::Closed => TicketStatus::Closed,
        }
    }
}

#[derive(
    Serialize, Deserialize, Copy, Clone, Debug, sqlx::Type, PartialEq, Eq, async_graphql::Enum,
)]
#[serde(crate = "rocket::serde", rename_all = "snake_case")]
#[sqlx(type_name = "ticket_priority", rename_all = "snake_case")]
pub enum TicketPriority {
    Low,
    Medium,
    High,
    Critical,
}

impl TicketPriority {
    pub fn as_str(&self) -> &'static str {
        match self {
            TicketPriority::Low => "low",
            TicketPriority::Medium => "medium",
            TicketPriority::High => "high",
            TicketPriority::Critical => "critical",
        }
    }

    pub fn from_str(s: &str) -> Result<Self, String> {
        match s {
            "low" => Ok(TicketPriority::Low),
            "medium" => Ok(TicketPriority::Medium),
            "high" => Ok(TicketPriority::High),
            "critical" => Ok(TicketPriority::Critical),
            _ => Err(format!("Invalid ticket priority: {}", s)),
        }
    }
}

impl From<crate::entity::enums::TicketPriorityEnum> for TicketPriority {
    fn from(e: crate::entity::enums::TicketPriorityEnum) -> Self {
        match e {
            crate::entity::enums::TicketPriorityEnum::Low => TicketPriority::Low,
            crate::entity::enums::TicketPriorityEnum::Medium => TicketPriority::Medium,
            crate::entity::enums::TicketPriorityEnum::High => TicketPriority::High,
            crate::entity::enums::TicketPriorityEnum::Critical => TicketPriority::Critical,
        }
    }
}

// ======================== ATTACHMENT ========================

/// Represents a single attachment linked to an asset record.
#[derive(Serialize, Deserialize, Clone, Debug, async_graphql::SimpleObject)]
#[serde(crate = "rocket::serde")]
pub struct Attachment {
    pub id: uuid::Uuid,
    pub name: String,
    pub file_path: String,
    pub file_size: i64,
    pub mime_type: String,
    pub created_at: Option<chrono::DateTime<chrono::Utc>>,
}

// ======================== TICKET ========================

#[derive(Serialize, Deserialize, Clone, Debug, sqlx::FromRow)]
#[serde(crate = "rocket::serde")]
pub struct Ticket {
    pub id: uuid::Uuid,
    pub ticket_number: Option<String>,
    pub title: String,
    pub description: Option<String>,
    pub status: TicketStatus,
    pub priority: TicketPriority,
    pub company_id: Option<uuid::Uuid>,
    pub attachment_asset_ids: Vec<uuid::Uuid>,
    pub created_by: String,
    pub created_at: Option<chrono::DateTime<chrono::Utc>>,
    pub updated_at: Option<chrono::DateTime<chrono::Utc>>,
}

impl From<crate::entity::ticket::Model> for Ticket {
    fn from(m: crate::entity::ticket::Model) -> Self {
        Self {
            id: m.id,
            ticket_number: m.ticket_number,
            title: m.title,
            description: m.description,
            status: m.status.into(),
            priority: m.priority.into(),
            company_id: m.company_id,
            attachment_asset_ids: m.attachment_asset_ids,
            created_by: m.created_by,
            created_at: Some(m.created_at),
            updated_at: Some(m.updated_at),
        }
    }
}

#[async_graphql::Object]
impl Ticket {
    async fn id(&self) -> uuid::Uuid {
        self.id
    }
    async fn ticket_number(&self) -> Option<&str> {
        self.ticket_number.as_deref()
    }
    async fn title(&self) -> &str {
        &self.title
    }
    async fn description(&self) -> Option<&str> {
        self.description.as_deref()
    }
    async fn status(&self) -> TicketStatus {
        self.status
    }
    async fn priority(&self) -> TicketPriority {
        self.priority
    }
    async fn company_id(&self) -> Option<uuid::Uuid> {
        self.company_id
    }
    async fn attachment_asset_ids(&self) -> &[uuid::Uuid] {
        &self.attachment_asset_ids
    }
    async fn created_by(&self) -> &str {
        &self.created_by
    }
    async fn created_at(&self) -> Option<chrono::DateTime<chrono::Utc>> {
        self.created_at
    }
    async fn updated_at(&self) -> Option<chrono::DateTime<chrono::Utc>> {
        self.updated_at
    }

    /// Resolve attached asset records from the assets table.
    async fn attachments(
        &self,
        ctx: &async_graphql::Context<'_>,
    ) -> async_graphql::Result<Vec<Attachment>> {
        if self.attachment_asset_ids.is_empty() {
            return Ok(vec![]);
        }
        let state = ctx.data::<crate::AppState>()?;
        use sea_orm::*;
        let db_backend = state.db.get_database_backend();
        let uuid_strs: Vec<String> = self.attachment_asset_ids.iter().map(|id| id.to_string()).collect();
        let array_str = format!("{{{}}}", uuid_strs.join(","));
        let stmt = Statement::from_sql_and_values(
            db_backend,
            "SELECT id, name, file_path, file_size, mime_type, created_at FROM assets WHERE id = ANY($1::uuid[])",
            [array_str.into()],
        );
        let rows = state.db.query_all(stmt).await?;
        let attachments = rows
            .iter()
            .map(|row| {
                Ok(Attachment {
                    id: row.try_get_by_index::<uuid::Uuid>(0)?,
                    name: row.try_get_by_index::<String>(1)?,
                    file_path: row.try_get_by_index::<String>(2)?,
                    file_size: row.try_get_by_index::<i64>(3)?,
                    mime_type: row.try_get_by_index::<String>(4)?,
                    created_at: row.try_get_by_index::<Option<chrono::DateTime<chrono::Utc>>>(5)?,
                })
            })
            .collect::<std::result::Result<Vec<_>, sea_orm::DbErr>>()?;
        Ok(attachments)
    }
}

// ======================== INPUT DTOs ========================

#[derive(Deserialize, Debug, async_graphql::InputObject, Clone)]
#[serde(crate = "rocket::serde")]
pub struct CreateTicketInput {
    pub title: String,
    pub description: Option<String>,
    pub status: Option<TicketStatus>,
    pub priority: Option<TicketPriority>,
    pub company_id: Option<uuid::Uuid>,
    pub attachment_asset_ids: Option<Vec<uuid::Uuid>>,
    pub created_by: Option<String>,
}

#[derive(Deserialize, Debug, async_graphql::InputObject, Clone)]
#[serde(crate = "rocket::serde")]
pub struct UpdateTicketInput {
    pub title: Option<String>,
    pub description: Option<String>,
    pub status: Option<TicketStatus>,
    pub priority: Option<TicketPriority>,
    pub attachment_asset_ids: Option<Vec<uuid::Uuid>>,
}

// ======================== PAGINATION ========================

pub struct TicketPagination;

impl Paginable for TicketPagination {
    fn allowed_columns() -> &'static [&'static str] {
        &[
            "id",
            "ticket_number",
            "title",
            "description",
            "status",
            "priority",
            "company_id",
            "created_by",
            "created_at",
            "updated_at",
        ]
    }

    fn base_select() -> &'static str {
        "SELECT id, ticket_number, title, description, status, priority, company_id, attachment_asset_ids, created_by, created_at, updated_at FROM tickets"
    }

    fn default_sort() -> (&'static str, bool) {
        ("created_at", true)
    }

    fn enum_columns() -> &'static [&'static str] {
        &["status", "priority"]
    }
}

#[derive(async_graphql::SimpleObject)]
pub struct PaginatedTickets {
    pub data: Vec<Ticket>,
    pub page: i64,
    pub limit: i64,
    pub total: i64,
    pub total_pages: i64,
}

// ======================== TRAIT ========================

/// Trait for managing asset attachments on any entity.
///
/// Mirrors the `Contactable` pattern from the contact module: any entity
/// implementing this trait gains standard attachment management helpers.
///
/// ```text
/// Client uploads files → gets asset UUIDs → passes to create/update ticket
///       → HasAttachments::sync_attachments persists UUID[] to DB column
/// ```
pub trait HasAttachments {
    /// Current asset UUID list.
    fn attachment_ids(&self) -> &[uuid::Uuid];

    /// Replace all attachments with new IDs.
    fn set_attachment_ids(&mut self, ids: Vec<uuid::Uuid>);

    /// Add a single asset ID (no-op if already present).
    fn add_attachment(&mut self, id: uuid::Uuid) {
        let ids = self.attachment_ids().to_vec();
        if !ids.contains(&id) {
            let mut new_ids = ids;
            new_ids.push(id);
            self.set_attachment_ids(new_ids);
        }
    }

    /// Remove a single asset ID.
    fn remove_attachment(&mut self, id: &uuid::Uuid) {
        let ids: Vec<uuid::Uuid> = self
            .attachment_ids()
            .iter()
            .filter(|x| *x != id)
            .copied()
            .collect();
        self.set_attachment_ids(ids);
    }
}

impl HasAttachments for Ticket {
    fn attachment_ids(&self) -> &[uuid::Uuid] {
        &self.attachment_asset_ids
    }

    fn set_attachment_ids(&mut self, ids: Vec<uuid::Uuid>) {
        self.attachment_asset_ids = ids;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn has_attachments_add_remove() {
        let mut t = Ticket {
            id: uuid::Uuid::new_v4(),
            ticket_number: None,
            title: "T".into(),
            description: None,
            status: TicketStatus::Open,
            priority: TicketPriority::Low,
            company_id: None,
            attachment_asset_ids: vec![],
            created_by: "me".into(),
            created_at: None,
            updated_at: None,
        };
        let a = uuid::Uuid::new_v4();
        let b = uuid::Uuid::new_v4();

        assert!(t.attachment_ids().is_empty());

        // add
        t.add_attachment(a);
        t.add_attachment(b);
        assert_eq!(t.attachment_ids().len(), 2);

        // add duplicate -> no-op
        t.add_attachment(a);
        assert_eq!(t.attachment_ids().len(), 2);

        // remove
        t.remove_attachment(&a);
        assert_eq!(t.attachment_ids(), &[b]);

        // set
        t.set_attachment_ids(vec![a, b]);
        assert_eq!(t.attachment_ids().len(), 2);
    }
}
