//! Unit tests for ticket enum conversions and helpers.

use crate::entity::enums::{TicketPriorityEnum, TicketStatusEnum};
use crate::features::ticket::types::{Ticket, TicketPriority, TicketStatus};

#[test]
fn test_ticket_status_as_and_from_str() {
    assert_eq!(TicketStatus::Open.as_str(), "open");
    assert_eq!(TicketStatus::InProgress.as_str(), "in_progress");
    assert_eq!(TicketStatus::Resolved.as_str(), "resolved");
    assert_eq!(TicketStatus::Closed.as_str(), "closed");

    assert_eq!(TicketStatus::from_str("open"), Ok(TicketStatus::Open));
    assert_eq!(TicketStatus::from_str("closed"), Ok(TicketStatus::Closed));
    assert!(TicketStatus::from_str("bogus").is_err());
}

#[test]
fn test_ticket_priority_as_and_from_str() {
    assert_eq!(TicketPriority::Low.as_str(), "low");
    assert_eq!(TicketPriority::Medium.as_str(), "medium");
    assert_eq!(TicketPriority::High.as_str(), "high");
    assert_eq!(TicketPriority::Critical.as_str(), "critical");

    assert_eq!(TicketPriority::from_str("high"), Ok(TicketPriority::High));
    assert!(TicketPriority::from_str("bogus").is_err());
}

#[test]
fn test_ticket_status_enum_conversion() {
    assert_eq!(TicketStatus::from(TicketStatusEnum::Open), TicketStatus::Open);
    assert_eq!(TicketStatus::from(TicketStatusEnum::InProgress), TicketStatus::InProgress);
    assert_eq!(TicketStatus::from(TicketStatusEnum::Resolved), TicketStatus::Resolved);
    assert_eq!(TicketStatus::from(TicketStatusEnum::Closed), TicketStatus::Closed);
}

#[test]
fn test_ticket_priority_enum_conversion() {
    assert_eq!(TicketPriority::from(TicketPriorityEnum::Low), TicketPriority::Low);
    assert_eq!(TicketPriority::from(TicketPriorityEnum::Critical), TicketPriority::Critical);
}

#[test]
fn test_ticket_pagination_trait() {
    use crate::services::repository::Paginable;
    use crate::features::ticket::types::TicketPagination;
    let cols = TicketPagination::allowed_columns();
    assert!(cols.contains(&"title"));
    assert!(cols.contains(&"status"));
    assert!(TicketPagination::base_select().contains("FROM tickets"));
    assert_eq!(TicketPagination::default_sort(), ("created_at", true));
    assert!(TicketPagination::enum_columns().contains(&"status"));
}

#[test]
fn test_ticket_has_attachments() {
    use crate::features::ticket::types::HasAttachments;
    // Use a Ticket instance
    let mut t = Ticket {
        id: uuid::Uuid::new_v4(),
        ticket_number: None,
        title: "t".into(),
        description: None,
        status: TicketStatus::Open,
        priority: TicketPriority::Low,
        company_id: None,
        attachment_asset_ids: vec![uuid::Uuid::new_v4()],
        created_by: "x".into(),
        created_at: Some(chrono::Utc::now()),
        updated_at: Some(chrono::Utc::now()),
    };
    assert_eq!(t.attachment_ids().len(), 1);
    t.set_attachment_ids(vec![]);
    assert!(t.attachment_ids().is_empty());
}

#[test]
fn test_ticket_from_model() {
    use crate::entity::enums::{TicketPriorityEnum, TicketStatusEnum};
    let m = crate::entity::ticket::Model {
        id: uuid::Uuid::new_v4(),
        ticket_number: Some("TKT-1".into()),
        title: "t".into(),
        description: Some("d".into()),
        status: TicketStatusEnum::Open,
        priority: TicketPriorityEnum::High,
        company_id: None,
        attachment_asset_ids: vec![],
        created_by: "x".into(),
        created_at: chrono::Utc::now(),
        updated_at: chrono::Utc::now(),
    };
    let t = Ticket::from(m);
    assert_eq!(t.title, "t");
    assert_eq!(t.ticket_number.as_deref(), Some("TKT-1"));
    assert_eq!(t.status, TicketStatus::Open);
    assert_eq!(t.priority, TicketPriority::High);
    assert!(t.created_at.is_some());
    assert!(t.updated_at.is_some());
}
