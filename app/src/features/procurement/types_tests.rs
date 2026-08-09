//! Unit tests for procurement types: From conversions.

use crate::features::procurement::types::{Material, MaterialInput, Milestone, MilestoneInput};

#[test]
fn test_material_from_input() {
    let m: Material = MaterialInput {
        name: "Besi".into(),
        quantity: 2,
        unit: "ton".into(),
        price: 1000.0,
    }
    .into();
    assert_eq!(m.name, "Besi");
    assert_eq!(m.quantity, 2);
    assert_eq!(m.unit, "ton");
    assert_eq!(m.price, 1000.0);
}

#[test]
fn test_milestone_from_input() {
    let m: Milestone = MilestoneInput {
        name: "M1".into(),
        description: Some("desc".into()),
        target_date: chrono::NaiveDate::from_ymd_opt(2026, 8, 10).unwrap(),
        actual_date: None,
        progress: 50,
        status: "active".into(),
    }
    .into();
    assert_eq!(m.name, "M1");
    assert_eq!(m.progress, 50);
    assert_eq!(m.description.as_deref(), Some("desc"));
    assert_eq!(m.target_date, chrono::NaiveDate::from_ymd_opt(2026, 8, 10).unwrap());
    assert_eq!(m.status, "active");
}
