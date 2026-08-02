use sea_orm::entity::prelude::*;

/// PG enum `contact_type` (email | phone | fax).
#[derive(Debug, Clone, PartialEq, Eq, EnumIter, DeriveActiveEnum, Copy, serde::Serialize, serde::Deserialize)]
#[sea_orm(rs_type = "String", db_type = "Enum", enum_name = "contact_type")]
pub enum ContactTypeEnum {
    #[sea_orm(string_value = "email")]
    Email,
    #[sea_orm(string_value = "phone")]
    Phone,
    #[sea_orm(string_value = "fax")]
    Fax,
}

/// PG enum `ticket_status` (open | in_progress | resolved | closed).
#[derive(Debug, Clone, PartialEq, Eq, EnumIter, DeriveActiveEnum, Copy, serde::Serialize, serde::Deserialize)]
#[sea_orm(rs_type = "String", db_type = "Enum", enum_name = "ticket_status")]
pub enum TicketStatusEnum {
    #[sea_orm(string_value = "open")]
    Open,
    #[sea_orm(string_value = "in_progress")]
    InProgress,
    #[sea_orm(string_value = "resolved")]
    Resolved,
    #[sea_orm(string_value = "closed")]
    Closed,
}

/// PG enum `ticket_priority` (low | medium | high | critical).
#[derive(Debug, Clone, PartialEq, Eq, EnumIter, DeriveActiveEnum, Copy, serde::Serialize, serde::Deserialize)]
#[sea_orm(rs_type = "String", db_type = "Enum", enum_name = "ticket_priority")]
pub enum TicketPriorityEnum {
    #[sea_orm(string_value = "low")]
    Low,
    #[sea_orm(string_value = "medium")]
    Medium,
    #[sea_orm(string_value = "high")]
    High,
    #[sea_orm(string_value = "critical")]
    Critical,
}

/// PG enum `procurement_status` (draft | active | completed | cancelled).
#[derive(Debug, Clone, PartialEq, Eq, EnumIter, DeriveActiveEnum, Copy, serde::Serialize, serde::Deserialize)]
#[sea_orm(rs_type = "String", db_type = "Enum", enum_name = "procurement_status")]
pub enum ProcurementStatusEnum {
    #[sea_orm(string_value = "draft")]
    Draft,
    #[sea_orm(string_value = "active")]
    Active,
    #[sea_orm(string_value = "completed")]
    Completed,
    #[sea_orm(string_value = "cancelled")]
    Cancelled,
}

/// PG enum `procurement_priority` (low | medium | high).
#[derive(Debug, Clone, PartialEq, Eq, EnumIter, DeriveActiveEnum, Copy, serde::Serialize, serde::Deserialize)]
#[sea_orm(rs_type = "String", db_type = "Enum", enum_name = "procurement_priority")]
pub enum ProcurementPriorityEnum {
    #[sea_orm(string_value = "low")]
    Low,
    #[sea_orm(string_value = "medium")]
    Medium,
    #[sea_orm(string_value = "high")]
    High,
}

/// PG enum `identifier_type` (national_identity | employee_identity).
#[derive(Debug, Clone, PartialEq, Eq, EnumIter, DeriveActiveEnum, Copy, serde::Serialize, serde::Deserialize)]
#[sea_orm(rs_type = "String", db_type = "Enum", enum_name = "identifier_type")]
pub enum IdentifierTypeEnum {
    #[sea_orm(string_value = "national_identity")]
    NationalIdentity,
    #[sea_orm(string_value = "employee_identity")]
    EmployeeIdentity,
}

impl From<crate::features::ticket::types::TicketStatus> for TicketStatusEnum {
    fn from(v: crate::features::ticket::types::TicketStatus) -> Self {
        match v {
            crate::features::ticket::types::TicketStatus::Open => TicketStatusEnum::Open,
            crate::features::ticket::types::TicketStatus::InProgress => TicketStatusEnum::InProgress,
            crate::features::ticket::types::TicketStatus::Resolved => TicketStatusEnum::Resolved,
            crate::features::ticket::types::TicketStatus::Closed => TicketStatusEnum::Closed,
        }
    }
}

impl From<crate::features::ticket::types::TicketPriority> for TicketPriorityEnum {
    fn from(v: crate::features::ticket::types::TicketPriority) -> Self {
        match v {
            crate::features::ticket::types::TicketPriority::Low => TicketPriorityEnum::Low,
            crate::features::ticket::types::TicketPriority::Medium => TicketPriorityEnum::Medium,
            crate::features::ticket::types::TicketPriority::High => TicketPriorityEnum::High,
            crate::features::ticket::types::TicketPriority::Critical => TicketPriorityEnum::Critical,
        }
    }
}

impl From<crate::features::procurement::types::ProcurementStatus> for ProcurementStatusEnum {
    fn from(v: crate::features::procurement::types::ProcurementStatus) -> Self {
        match v {
            crate::features::procurement::types::ProcurementStatus::Draft => ProcurementStatusEnum::Draft,
            crate::features::procurement::types::ProcurementStatus::Active => ProcurementStatusEnum::Active,
            crate::features::procurement::types::ProcurementStatus::Completed => ProcurementStatusEnum::Completed,
            crate::features::procurement::types::ProcurementStatus::Cancelled => ProcurementStatusEnum::Cancelled,
        }
    }
}

impl From<ProcurementStatusEnum> for crate::features::procurement::types::ProcurementStatus {
    fn from(v: ProcurementStatusEnum) -> Self {
        match v {
            ProcurementStatusEnum::Draft => crate::features::procurement::types::ProcurementStatus::Draft,
            ProcurementStatusEnum::Active => crate::features::procurement::types::ProcurementStatus::Active,
            ProcurementStatusEnum::Completed => crate::features::procurement::types::ProcurementStatus::Completed,
            ProcurementStatusEnum::Cancelled => crate::features::procurement::types::ProcurementStatus::Cancelled,
        }
    }
}

impl From<crate::features::procurement::types::ProcurementPriority> for ProcurementPriorityEnum {
    fn from(v: crate::features::procurement::types::ProcurementPriority) -> Self {
        match v {
            crate::features::procurement::types::ProcurementPriority::Low => ProcurementPriorityEnum::Low,
            crate::features::procurement::types::ProcurementPriority::Medium => ProcurementPriorityEnum::Medium,
            crate::features::procurement::types::ProcurementPriority::High => ProcurementPriorityEnum::High,
        }
    }
}

impl From<ProcurementPriorityEnum> for crate::features::procurement::types::ProcurementPriority {
    fn from(v: ProcurementPriorityEnum) -> Self {
        match v {
            ProcurementPriorityEnum::Low => crate::features::procurement::types::ProcurementPriority::Low,
            ProcurementPriorityEnum::Medium => crate::features::procurement::types::ProcurementPriority::Medium,
            ProcurementPriorityEnum::High => crate::features::procurement::types::ProcurementPriority::High,
        }
    }
}

impl std::fmt::Display for ProcurementStatusEnum {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        let s = match self {
            ProcurementStatusEnum::Draft => "draft",
            ProcurementStatusEnum::Active => "active",
            ProcurementStatusEnum::Completed => "completed",
            ProcurementStatusEnum::Cancelled => "cancelled",
        };
        write!(f, "{}", s)
    }
}

impl std::fmt::Display for ProcurementPriorityEnum {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        let s = match self {
            ProcurementPriorityEnum::Low => "low",
            ProcurementPriorityEnum::Medium => "medium",
            ProcurementPriorityEnum::High => "high",
        };
        write!(f, "{}", s)
    }
}

impl std::fmt::Display for ContactTypeEnum {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        let s = match self {
            ContactTypeEnum::Email => "email",
            ContactTypeEnum::Phone => "phone",
            ContactTypeEnum::Fax => "fax",
        };
        write!(f, "{}", s)
    }
}

impl std::fmt::Display for TicketStatusEnum {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        let s = match self {
            TicketStatusEnum::Open => "open",
            TicketStatusEnum::InProgress => "in_progress",
            TicketStatusEnum::Resolved => "resolved",
            TicketStatusEnum::Closed => "closed",
        };
        write!(f, "{}", s)
    }
}

impl std::fmt::Display for TicketPriorityEnum {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        let s = match self {
            TicketPriorityEnum::Low => "low",
            TicketPriorityEnum::Medium => "medium",
            TicketPriorityEnum::High => "high",
            TicketPriorityEnum::Critical => "critical",
        };
        write!(f, "{}", s)
    }
}
