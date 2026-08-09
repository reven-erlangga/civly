//! Unit tests for the entity enum conversions and Display impls.

use crate::entity::enums::{
    ContactTypeEnum, IdentifierTypeEnum, ProcurementPriorityEnum, ProcurementStatusEnum,
    TicketPriorityEnum, TicketStatusEnum,
};
use crate::features::procurement::types::ProcurementPriority as PP;
use crate::features::procurement::types::ProcurementStatus as PS;
use crate::features::ticket::types::TicketPriority as TP;
use crate::features::ticket::types::TicketStatus as TS;

#[test]
fn test_contact_type_display() {
    assert_eq!(ContactTypeEnum::Email.to_string(), "email");
    assert_eq!(ContactTypeEnum::Phone.to_string(), "phone");
    assert_eq!(ContactTypeEnum::Fax.to_string(), "fax");
}

#[test]
fn test_ticket_status_display_and_from() {
    assert_eq!(TicketStatusEnum::Open.to_string(), "open");
    assert_eq!(TicketStatusEnum::InProgress.to_string(), "in_progress");
    assert_eq!(TicketStatusEnum::Resolved.to_string(), "resolved");
    assert_eq!(TicketStatusEnum::Closed.to_string(), "closed");

    assert_eq!(TicketStatusEnum::from(TS::Open), TicketStatusEnum::Open);
    assert_eq!(TicketStatusEnum::from(TS::InProgress), TicketStatusEnum::InProgress);
    assert_eq!(TicketStatusEnum::from(TS::Resolved), TicketStatusEnum::Resolved);
    assert_eq!(TicketStatusEnum::from(TS::Closed), TicketStatusEnum::Closed);
}

#[test]
fn test_ticket_priority_display_and_from() {
    assert_eq!(TicketPriorityEnum::Low.to_string(), "low");
    assert_eq!(TicketPriorityEnum::Medium.to_string(), "medium");
    assert_eq!(TicketPriorityEnum::High.to_string(), "high");
    assert_eq!(TicketPriorityEnum::Critical.to_string(), "critical");

    assert_eq!(TicketPriorityEnum::from(TP::Low), TicketPriorityEnum::Low);
    assert_eq!(TicketPriorityEnum::from(TP::Critical), TicketPriorityEnum::Critical);
}

#[test]
fn test_procurement_status_roundtrip() {
    assert_eq!(ProcurementStatusEnum::Draft.to_string(), "draft");
    assert_eq!(ProcurementStatusEnum::Active.to_string(), "active");
    assert_eq!(ProcurementStatusEnum::Completed.to_string(), "completed");
    assert_eq!(ProcurementStatusEnum::Cancelled.to_string(), "cancelled");

    assert_eq!(ProcurementStatusEnum::from(PS::Draft), ProcurementStatusEnum::Draft);
    assert_eq!(ProcurementStatusEnum::from(PS::Cancelled), ProcurementStatusEnum::Cancelled);

    assert_eq!(PS::from(ProcurementStatusEnum::Active), PS::Active);
    assert_eq!(PS::from(ProcurementStatusEnum::Completed), PS::Completed);
}

#[test]
fn test_procurement_priority_roundtrip() {
    assert_eq!(ProcurementPriorityEnum::Low.to_string(), "low");
    assert_eq!(ProcurementPriorityEnum::Medium.to_string(), "medium");
    assert_eq!(ProcurementPriorityEnum::High.to_string(), "high");

    assert_eq!(ProcurementPriorityEnum::from(PP::Low), ProcurementPriorityEnum::Low);
    assert_eq!(PP::from(ProcurementPriorityEnum::High), PP::High);
}

#[test]
fn test_identifier_type_equality() {
    // IdentifierTypeEnum has no Display/From, but ensure variants construct + compare.
    let a = IdentifierTypeEnum::NationalIdentity;
    let b = IdentifierTypeEnum::NationalIdentity;
    let c = IdentifierTypeEnum::EmployeeIdentity;
    assert_eq!(a, b);
    assert_ne!(a, c);
}
