use super::censor::CensorService;
use super::types::ContactType;
use crate::entity::contact;
use crate::AppState;
use async_graphql::Result as FieldResult;
use sea_orm::*;

pub struct ContactService;

pub struct SyncedContacts {
    pub email_contact_id: Option<uuid::Uuid>,
    pub phone_contact_id: Option<uuid::Uuid>,
    pub fax_contact_id: Option<uuid::Uuid>,
}

pub trait Contactable {
    fn email_contact(&self) -> (Option<&str>, Option<uuid::Uuid>);
    fn phone_contact(&self) -> (Option<&str>, Option<uuid::Uuid>);
    fn fax_contact(&self) -> (Option<&str>, Option<uuid::Uuid>);
}

impl ContactService {
    pub async fn sync_contact_field(
        state: &AppState,
        existing_id: Option<uuid::Uuid>,
        new_value: Option<&str>,
        contact_type: ContactType,
    ) -> FieldResult<Option<uuid::Uuid>> {
        // Map the feature enum to the DB enum variant.
        let db_type = match contact_type {
            ContactType::Email => crate::entity::enums::ContactTypeEnum::Email,
            ContactType::Phone => crate::entity::enums::ContactTypeEnum::Phone,
            ContactType::Fax => crate::entity::enums::ContactTypeEnum::Fax,
        };
        match (existing_id, new_value) {
            // Case 1: No existing contact, new value is provided and not empty
            (None, Some(val)) if !val.trim().is_empty() => {
                let id = uuid::Uuid::new_v4();
                let censored = CensorService::censor(val, &contact_type);
                let model = contact::ActiveModel {
                    id: Set(id),
                    censored: Set(Some(censored)),
                    encrypted: Set(None),
                    r#type: Set(db_type),
                    created_at: Set(chrono::Utc::now()),
                };
                model.insert(&state.db).await?;
                Ok(Some(id))
            }
            // Case 2: Existing contact, new value is provided and not empty
            (Some(id), Some(val)) if !val.trim().is_empty() => {
                let censored = CensorService::censor(val, &contact_type);
                let model = contact::ActiveModel {
                    id: Set(id),
                    censored: Set(Some(censored)),
                    encrypted: Set(None),
                    r#type: Set(db_type),
                    created_at: Set(chrono::Utc::now()),
                };
                model.update(&state.db).await?;
                Ok(Some(id))
            }
            // Case 3: Existing contact, but new value is empty/whitespace or None (deleted/cleared)
            (Some(id), val) if val.is_none() || val.unwrap().trim().is_empty() => {
                contact::Entity::delete_by_id(id).exec(&state.db).await?;
                Ok(None)
            }
            // Case 4: No existing contact, and no new value
            _ => Ok(None),
        }
    }

    pub async fn sync_all<T: Contactable>(
        state: &AppState,
        entity: &T,
    ) -> FieldResult<SyncedContacts> {
        let (email_val, email_id) = entity.email_contact();
        let (phone_val, phone_id) = entity.phone_contact();
        let (fax_val, fax_id) = entity.fax_contact();

        let email_contact_id =
            Self::sync_contact_field(state, email_id, email_val, ContactType::Email).await?;
        let phone_contact_id =
            Self::sync_contact_field(state, phone_id, phone_val, ContactType::Phone).await?;
        let fax_contact_id =
            Self::sync_contact_field(state, fax_id, fax_val, ContactType::Fax).await?;

        Ok(SyncedContacts {
            email_contact_id,
            phone_contact_id,
            fax_contact_id,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    struct DummyEntity {
        email: Option<String>,
        email_id: Option<uuid::Uuid>,
        phone: Option<String>,
        phone_id: Option<uuid::Uuid>,
        fax: Option<String>,
        fax_id: Option<uuid::Uuid>,
    }

    impl Contactable for DummyEntity {
        fn email_contact(&self) -> (Option<&str>, Option<uuid::Uuid>) {
            (self.email.as_deref(), self.email_id)
        }
        fn phone_contact(&self) -> (Option<&str>, Option<uuid::Uuid>) {
            (self.phone.as_deref(), self.phone_id)
        }
        fn fax_contact(&self) -> (Option<&str>, Option<uuid::Uuid>) {
            (self.fax.as_deref(), self.fax_id)
        }
    }

    #[test]
    fn test_contactable_mapping() {
        let email_id = uuid::Uuid::new_v4();
        let entity = DummyEntity {
            email: Some("test@company.id".to_string()),
            email_id: Some(email_id),
            phone: None,
            phone_id: None,
            fax: Some("12345".to_string()),
            fax_id: None,
        };

        let (e_val, e_id) = entity.email_contact();
        assert_eq!(e_val, Some("test@company.id"));
        assert_eq!(e_id, Some(email_id));

        let (p_val, p_id) = entity.phone_contact();
        assert_eq!(p_val, None);
        assert_eq!(p_id, None);

        let (f_val, f_id) = entity.fax_contact();
        assert_eq!(f_val, Some("12345"));
        assert_eq!(f_id, None);
    }
}
