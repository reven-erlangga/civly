//! Unit tests for ticket enum conversions and helpers.

use crate::entity::enums::{TicketPriorityEnum, TicketStatusEnum};
use crate::features::ticket::types::{TicketPriority, TicketStatus};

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
