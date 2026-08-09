//! Unit tests for contact types.

use crate::entity::enums::ContactTypeEnum;
use crate::features::contact::types::ContactType;

#[test]
fn test_contact_type_from_str() {
    assert_eq!(ContactType::from_str("email"), ContactType::Email);
    assert_eq!(ContactType::from_str("PHONE"), ContactType::Phone);
    assert_eq!(ContactType::from_str("fax"), ContactType::Fax);
    // unknown -> Email
    assert_eq!(ContactType::from_str("bogus"), ContactType::Email);
}

#[test]
fn test_contact_type_to_str() {
    assert_eq!(ContactType::Email.to_str(), "email");
    assert_eq!(ContactType::Phone.to_str(), "phone");
    assert_eq!(ContactType::Fax.to_str(), "fax");
}

#[test]
fn test_contact_type_display() {
    assert_eq!(ContactType::Email.to_string(), "email");
    assert_eq!(ContactType::Phone.to_string(), "phone");
}

#[test]
fn test_contact_type_from_enum() {
    assert_eq!(ContactType::from(ContactTypeEnum::Email), ContactType::Email);
    assert_eq!(ContactType::from(ContactTypeEnum::Phone), ContactType::Phone);
    assert_eq!(ContactType::from(ContactTypeEnum::Fax), ContactType::Fax);
}
