use super::auth::AdminUser;
use super::types::{
    Client, ClientType, CreateClientInput, CreateClientTypeInput, CreateOfficerInput,
    CreateProcurementAssetInput, CreateProcurementDocumentInput, CreateProcurementFormInput,
    CreateProcurementInput, CreateProcurementMilestoneInput, CreateProcurementTypeInput,
    MLPWeights, Material, Milestone, Officer, Procurement, ProcurementAsset, ProcurementDocument,
    ProcurementForm, ProcurementMilestone, ProcurementPriority, ProcurementStatus, ProcurementType,
    UpdateProcurementAssetInput, UpdateProcurementInput, UpdateProcurementMilestoneInput,
};
use crate::entity::{
    client, client_type, officer, procurement, procurement_asset, procurement_document,
    procurement_form, procurement_milestone, procurement_type,
};
use crate::features::activity::service::{ActivityLoggable, ActivityService, FieldChange};
use crate::features::contact::service::ContactService;
use std::str::FromStr;
use crate::features::contact::types::ContactType;
use crate::features::identifier::service::IdentifierService;
use crate::features::identifier::types::IdentifierType;
use crate::features::logs::log_action_to_redis;
use crate::repository::base::BaseRepository;
use crate::repository::officer_repo::OfficerRepository;
use crate::repository::procurement_repo::ProcurementRepository;
use crate::AppState;
use async_graphql::Result as FieldResult;
use redis::AsyncCommands;
use sea_orm::*;

pub struct ProcurementService;

// ── SeaORM model → GraphQL type conversion ────────────────────────────────────

impl From<procurement::Model> for Procurement {
    fn from(m: procurement::Model) -> Self {
        Self {
            id: m.id,
            code: m.code,
            service_provider: m.service_provider,
            name: m.name,
            description: m.description,
            budget: m.budget.to_string().parse::<f64>().unwrap_or(0.0),
            deadline: m.deadline,
            status: m.status.into(),
            materials: serde_json::from_value(m.materials).unwrap_or_default(),
            upcoming_event_ids: serde_json::from_value(m.upcoming_event_ids).unwrap_or_default(),
            administration_document_ids: serde_json::from_value(m.administration_document_ids)
                .unwrap_or_default(),
            milestones: serde_json::from_value(m.milestones).unwrap_or_default(),
            priority: m.priority.into(),
            start_date: m.start_date,
            category: m.category,
            currency: m.currency,
            location: m.location,
            progress: m.progress,
            officer_id: m.officer_id,
            client_id: m.client_id,
            procurement_type_id: m.procurement_type_id,
            procurement_form_id: m.procurement_form_id,
            settings: m.settings,
            notes: m.notes,
            created_at: Some(m.created_at),
            updated_at: Some(m.updated_at),
            deleted_at: m.deleted_at,
        }
    }
}

// ── Officer ─────────────────────────────────────────────────────────────────

impl From<officer::Model> for Officer {
    fn from(m: officer::Model) -> Self {
        Self {
            id: m.id,
            name: m.name,
            title: m.title,
            division: m.division,
            email_contact_id: m.email_contact_id,
            phone_contact_id: m.phone_contact_id,
            nip_identifier_id: m.nip_identifier_id,
            created_at: Some(m.created_at),
        }
    }
}

// ── ProcurementDocument ──────────────────────────────────────────────────────

impl From<procurement_document::Model> for ProcurementDocument {
    fn from(m: procurement_document::Model) -> Self {
        Self {
            id: m.id,
            procurement_id: m.procurement_id,
            identity: m.identity,
            url: m.url,
            meta: m.meta,
            created_at: Some(m.created_at),
        }
    }
}

// ── ProcurementMilestone ─────────────────────────────────────────────────────

impl From<procurement_milestone::Model> for ProcurementMilestone {
    fn from(m: procurement_milestone::Model) -> Self {
        Self {
            id: m.id,
            procurement_id: m.procurement_id,
            name: m.name,
            description: m.description,
            target_date: m.target_date,
            actual_date: m.actual_date,
            progress: m.progress,
            status: m.status,
            created_at: Some(m.created_at),
            updated_at: Some(m.updated_at),
        }
    }
}

// ── ProcurementAsset ─────────────────────────────────────────────────────────

impl From<procurement_asset::Model> for ProcurementAsset {
    fn from(m: procurement_asset::Model) -> Self {
        Self {
            id: m.id,
            procurement_id: m.procurement_id,
            asset_name: m.asset_name,
            specification: m.specification,
            quantity: m.quantity,
            unit: m.unit,
            created_at: Some(m.created_at),
            updated_at: Some(m.updated_at),
        }
    }
}

impl ActivityLoggable for Procurement {
    fn entity_id(&self) -> uuid::Uuid {
        self.id
    }
    fn entity_type(&self) -> &'static str {
        "Procurement"
    }
    fn display_name(&self) -> String {
        format!("{} ({})", self.name, self.code)
    }
    fn track_changes(old: &Self, new: &Self) -> Vec<FieldChange> {
        let mut t = FieldChange::tracker();
        t.changed("name", &old.name, &new.name);
        t.changed_opt(
            "service_provider",
            &old.service_provider,
            &new.service_provider,
        );
        t.changed_opt("description", &old.description, &new.description);
        t.changed_display("budget", &old.budget, &new.budget);
        t.changed_opt_display("deadline", &old.deadline, &new.deadline);
        t.changed_display("status", &old.status, &new.status);
        t.changed_display("priority", &old.priority, &new.priority);
        t.changed_opt_display("officer_id", &old.officer_id, &new.officer_id);
        t.changed_opt("notes", &old.notes, &new.notes);
        if old.materials.len() != new.materials.len() {
            t.changed_display(
                "materials_count",
                &old.materials.len(),
                &new.materials.len(),
            );
        }
        if old.milestones.len() != new.milestones.len() {
            t.changed_display(
                "milestones_count",
                &old.milestones.len(),
                &new.milestones.len(),
            );
        }
        t.into_changes()
    }
}

impl ActivityLoggable for Officer {
    fn entity_id(&self) -> uuid::Uuid {
        self.id
    }
    fn entity_type(&self) -> &'static str {
        "Officer"
    }
    fn display_name(&self) -> String {
        self.name.clone()
    }
}

impl ActivityLoggable for ProcurementDocument {
    fn entity_id(&self) -> uuid::Uuid {
        self.id
    }
    fn entity_type(&self) -> &'static str {
        "ProcurementDocument"
    }
    fn procurement_id(&self) -> Option<uuid::Uuid> {
        Some(self.procurement_id)
    }
    fn display_name(&self) -> String {
        self.meta
            .get("file_name")
            .and_then(|v| v.as_str())
            .unwrap_or("document")
            .to_string()
    }
}

impl ActivityLoggable for ProcurementMilestone {
    fn entity_id(&self) -> uuid::Uuid {
        self.id
    }
    fn entity_type(&self) -> &'static str {
        "ProcurementMilestone"
    }
    fn procurement_id(&self) -> Option<uuid::Uuid> {
        Some(self.procurement_id)
    }
    fn display_name(&self) -> String {
        self.name.clone()
    }
    fn track_changes(old: &Self, new: &Self) -> Vec<FieldChange> {
        let mut t = FieldChange::tracker();
        t.changed("name", &old.name, &new.name);
        t.changed_opt("description", &old.description, &new.description);
        t.changed_opt_display("target_date", &old.target_date, &new.target_date);
        t.changed_opt_display("actual_date", &old.actual_date, &new.actual_date);
        t.changed_opt_display("progress", &old.progress, &new.progress);
        t.changed_opt("status", &old.status, &new.status);
        t.into_changes()
    }
}

impl ActivityLoggable for ProcurementAsset {
    fn entity_id(&self) -> uuid::Uuid {
        self.id
    }
    fn entity_type(&self) -> &'static str {
        "ProcurementAsset"
    }
    fn procurement_id(&self) -> Option<uuid::Uuid> {
        Some(self.procurement_id)
    }
    fn display_name(&self) -> String {
        self.asset_name.clone()
    }
    fn track_changes(old: &Self, new: &Self) -> Vec<FieldChange> {
        let mut t = FieldChange::tracker();
        t.changed("asset_name", &old.asset_name, &new.asset_name);
        t.changed_opt("specification", &old.specification, &new.specification);
        t.changed_opt_display("quantity", &old.quantity, &new.quantity);
        t.changed_opt("unit", &old.unit, &new.unit);
        t.into_changes()
    }
}

impl MLPWeights {
    pub fn new_random() -> Self {
        let mut weights = Self {
            w1: vec![vec![0.0; 3]; 4],
            b1: vec![0.0; 4],
            w2: vec![vec![0.0; 4]; 3],
            b2: vec![0.0; 3],
        };

        let mut seed = 42u64;
        let mut rand_f = || {
            seed = seed
                .wrapping_mul(6364136223846793005)
                .wrapping_add(1442695040888963407);
            ((seed as f64) / (u64::MAX as f64)) - 0.5
        };

        for i in 0..4 {
            for j in 0..3 {
                weights.w1[i][j] = rand_f();
            }
            weights.b1[i] = rand_f() * 0.1;
        }

        for i in 0..3 {
            for j in 0..4 {
                weights.w2[i][j] = rand_f();
            }
            weights.b2[i] = rand_f() * 0.1;
        }

        weights
    }

    pub fn sigmoid(x: f64) -> f64 {
        1.0 / (1.0 + (-x).exp())
    }

    pub fn softmax(z: &[f64]) -> Vec<f64> {
        let max_z = z.iter().cloned().fold(f64::NEG_INFINITY, f64::max);
        let exps: Vec<f64> = z.iter().map(|&x| (x - max_z).exp()).collect();
        let sum_exps: f64 = exps.iter().sum();
        exps.into_iter().map(|x| x / sum_exps).collect()
    }

    pub fn predict(&self, input: &[f64; 3]) -> (Vec<f64>, usize) {
        let mut h = vec![0.0; 4];
        for i in 0..4 {
            let mut val = self.b1[i];
            for j in 0..3 {
                val += self.w1[i][j] * input[j];
            }
            h[i] = Self::sigmoid(val);
        }

        let mut z2 = vec![0.0; 3];
        for i in 0..3 {
            let mut val = self.b2[i];
            for j in 0..4 {
                val += self.w2[i][j] * h[j];
            }
            z2[i] = val;
        }

        let probs = Self::softmax(&z2);
        let mut max_idx = 0;
        let mut max_val = probs[0];
        for (idx, &p) in probs.iter().enumerate().skip(1) {
            if p > max_val {
                max_val = p;
                max_idx = idx;
            }
        }

        (probs, max_idx)
    }

    pub fn train(&mut self, inputs: &[[f64; 3]], targets: &[usize], epochs: usize, lr: f64) {
        for _ in 0..epochs {
            for (x, &t) in inputs.iter().zip(targets.iter()) {
                let mut h = vec![0.0; 4];
                for i in 0..4 {
                    let mut val = self.b1[i];
                    for j in 0..3 {
                        val += self.w1[i][j] * x[j];
                    }
                    h[i] = Self::sigmoid(val);
                }

                let mut z2 = vec![0.0; 3];
                for i in 0..3 {
                    let mut val = self.b2[i];
                    for j in 0..4 {
                        val += self.w2[i][j] * h[j];
                    }
                    z2[i] = val;
                }

                let probs = Self::softmax(&z2);

                let mut dz2 = vec![0.0; 3];
                for i in 0..3 {
                    let target_val = if i == t { 1.0 } else { 0.0 };
                    dz2[i] = probs[i] - target_val;
                }

                for i in 0..3 {
                    for j in 0..4 {
                        self.w2[i][j] -= lr * dz2[i] * h[j];
                    }
                    self.b2[i] -= lr * dz2[i];
                }

                let mut dh = vec![0.0; 4];
                for j in 0..4 {
                    for i in 0..3 {
                        dh[j] += self.w2[i][j] * dz2[i];
                    }
                }

                let mut dz1 = vec![0.0; 4];
                for i in 0..4 {
                    dz1[i] = dh[i] * h[i] * (1.0 - h[i]);
                }

                for i in 0..4 {
                    for j in 0..3 {
                        self.w1[i][j] -= lr * dz1[i] * x[j];
                    }
                    self.b1[i] -= lr * dz1[i];
                }
            }
        }
    }
}

impl ProcurementService {
    // ClientType CRUD
    pub async fn create_client_type(
        state: &AppState,
        input: CreateClientTypeInput,
    ) -> FieldResult<ClientType> {
        let id = uuid::Uuid::new_v4();
        let now = chrono::Utc::now();
        let model = client_type::ActiveModel {
            id: Set(id),
            name: Set(input.name),
            description: Set(input.description),
            created_at: Set(now),
        };
        let result = model.insert(&state.db).await?;
        Ok(ClientType {
            id: result.id,
            name: result.name,
            description: result.description,
            created_at: Some(result.created_at),
        })
    }

    pub async fn find_all_client_types(state: &AppState) -> FieldResult<Vec<ClientType>> {
        let list = client_type::Entity::find()
            .order_by(client_type::Column::Name, sea_orm::Order::Asc)
            .all(&state.db)
            .await?;
        Ok(list
            .into_iter()
            .map(|r| ClientType {
                id: r.id,
                name: r.name,
                description: r.description,
                created_at: Some(r.created_at),
            })
            .collect())
    }

    // Client CRUD
    pub async fn create_client(state: &AppState, input: CreateClientInput) -> FieldResult<Client> {
        let id = uuid::Uuid::new_v4();
        let now = chrono::Utc::now();
        let model = client::ActiveModel {
            id: Set(id),
            name: Set(input.name),
            client_type_id: Set(input.client_type_id),
            created_at: Set(now),
        };
        let result = model.insert(&state.db).await?;
        Ok(Client {
            id: result.id,
            name: result.name,
            client_type_id: result.client_type_id,
            created_at: Some(result.created_at),
        })
    }

    pub async fn find_all_clients(state: &AppState) -> FieldResult<Vec<Client>> {
        let list = client::Entity::find()
            .order_by(client::Column::Name, sea_orm::Order::Asc)
            .all(&state.db)
            .await?;
        Ok(list
            .into_iter()
            .map(|r| Client {
                id: r.id,
                name: r.name,
                client_type_id: r.client_type_id,
                created_at: Some(r.created_at),
            })
            .collect())
    }

    // ProcurementType CRUD
    pub async fn create_procurement_type(
        state: &AppState,
        input: CreateProcurementTypeInput,
    ) -> FieldResult<ProcurementType> {
        let id = uuid::Uuid::new_v4();
        let now = chrono::Utc::now();
        let model = procurement_type::ActiveModel {
            id: Set(id),
            name: Set(input.name),
            code_prefix: Set(input.code_prefix),
            description: Set(input.description),
            created_at: Set(now),
        };
        let result = model.insert(&state.db).await?;
        Ok(ProcurementType {
            id: result.id,
            name: result.name,
            code_prefix: result.code_prefix,
            description: result.description,
            created_at: Some(result.created_at),
        })
    }

    pub async fn find_all_procurement_types(state: &AppState) -> FieldResult<Vec<ProcurementType>> {
        let list = procurement_type::Entity::find()
            .order_by(procurement_type::Column::Name, sea_orm::Order::Asc)
            .all(&state.db)
            .await?;
        Ok(list
            .into_iter()
            .map(|r| ProcurementType {
                id: r.id,
                name: r.name,
                code_prefix: r.code_prefix,
                description: r.description,
                created_at: Some(r.created_at),
            })
            .collect())
    }

    // ProcurementForm CRUD
    pub async fn create_procurement_form(
        state: &AppState,
        input: CreateProcurementFormInput,
    ) -> FieldResult<ProcurementForm> {
        let id = uuid::Uuid::new_v4();
        let now = chrono::Utc::now();
        let model = procurement_form::ActiveModel {
            id: Set(id),
            name: Set(input.name),
            procurement_type_id: Set(Some(input.procurement_type_id)),
            schema: Set(input.schema.0),
            created_at: Set(now),
        };
        let result = model.insert(&state.db).await?;
        Ok(ProcurementForm {
            id: result.id,
            name: result.name,
            procurement_type_id: result.procurement_type_id,
            schema: result.schema,
            created_at: Some(result.created_at),
        })
    }

    pub async fn find_all_procurement_forms(state: &AppState) -> FieldResult<Vec<ProcurementForm>> {
        let list = procurement_form::Entity::find()
            .order_by(procurement_form::Column::Name, sea_orm::Order::Asc)
            .all(&state.db)
            .await?;
        Ok(list
            .into_iter()
            .map(|r| ProcurementForm {
                id: r.id,
                name: r.name,
                procurement_type_id: r.procurement_type_id,
                schema: r.schema,
                created_at: Some(r.created_at),
            })
            .collect())
    }

    pub async fn train_model(
        db: &sea_orm::DatabaseConnection,
        redis_client: &redis::Client,
    ) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
        let records = procurement::Entity::find()
            .filter(procurement::Column::DeletedAt.is_null())
            .all(db)
            .await?;

        if records.is_empty() {
            return Ok(());
        }

        let mut inputs = Vec::new();
        let mut targets = Vec::new();

        for rec in records {
            let budget_val = rec.budget.to_string().parse::<f64>().unwrap_or(0.0);
            let priority = match rec.priority {
                crate::entity::enums::ProcurementPriorityEnum::Medium => ProcurementPriority::Medium,
                crate::entity::enums::ProcurementPriorityEnum::High => ProcurementPriority::High,
                _ => ProcurementPriority::Low,
            };
            let deadline = rec.deadline;
            let created_at = rec.created_at;
            let materials_list: Vec<Material> =
                serde_json::from_value(rec.materials).unwrap_or_default();

            let budget_norm = (budget_val / 10_000_000.0).min(1.0);
            let mat_count_norm = (materials_list.len() as f64 / 100.0).min(1.0);

            let deadline_dt = deadline
                .map(|d| {
                    d.and_hms_opt(0, 0, 0)
                        .unwrap()
                        .and_local_timezone(chrono::Utc)
                        .unwrap()
                })
                .unwrap_or_else(|| chrono::Utc::now() + chrono::Duration::days(30));
            let created_dt = created_at;
            let days = deadline_dt.signed_duration_since(created_dt).num_days() as f64;
            let days_norm = (days / 365.0).max(0.0).min(1.0);

            inputs.push([budget_norm, mat_count_norm, days_norm]);

            let target_cls = match priority {
                ProcurementPriority::Low => 0,
                ProcurementPriority::Medium => 1,
                ProcurementPriority::High => 2,
            };
            targets.push(target_cls);
        }

        let mut model = Self::get_model_weights(redis_client).await;
        model.train(&inputs, &targets, 50, 0.1);

        let mut conn = redis_client.get_multiplexed_tokio_connection().await?;
        let serialized = serde_json::to_string(&model)?;
        let _: () = conn.set("nn:weights", serialized).await?;

        Ok(())
    }

    pub async fn get_model_weights(redis_client: &redis::Client) -> MLPWeights {
        if let Ok(mut conn) = redis_client.get_multiplexed_tokio_connection().await {
            let val: Result<String, redis::RedisError> = conn.get("nn:weights").await;
            if let Ok(json_str) = val {
                if let Ok(model) = serde_json::from_str::<MLPWeights>(&json_str) {
                    return model;
                }
            }
        }
        MLPWeights::new_random()
    }

    pub async fn predict_priority(
        redis_client: &redis::Client,
        budget: f64,
        materials_count: usize,
        deadline: Option<chrono::NaiveDate>,
    ) -> ProcurementPriority {
        let budget_norm = (budget / 10_000_000.0).min(1.0);
        let mat_count_norm = (materials_count as f64 / 100.0).min(1.0);
        let days = deadline
            .map(|d| (d - chrono::Utc::now().naive_utc().date()).num_days() as f64)
            .unwrap_or(30.0);
        let days_norm = (days / 365.0).max(0.0).min(1.0);

        let model = Self::get_model_weights(redis_client).await;
        let (_, class_idx) = model.predict(&[budget_norm, mat_count_norm, days_norm]);

        match class_idx {
            0 => ProcurementPriority::Low,
            1 => ProcurementPriority::Medium,
            _ => ProcurementPriority::High,
        }
    }

    pub async fn generate_code(
        state: &AppState,
        procurement_type_id: Option<uuid::Uuid>,
    ) -> String {
        let prefix = if let Some(type_id) = procurement_type_id {
            procurement_type::Entity::find_by_id(type_id)
                .one(&state.db)
                .await
                .ok()
                .flatten()
                .map(|pt| pt.code_prefix)
                .unwrap_or_else(|| "PRQ".to_string())
        } else {
            "PRQ".to_string()
        };
        let rand_val = uuid::Uuid::new_v4().to_string()[..6].to_uppercase();
        format!(
            "{}-{}-{}",
            prefix,
            chrono::Utc::now().format("%Y%m%d"),
            rand_val
        )
    }

    pub async fn create_officer(
        state: &AppState,
        input: CreateOfficerInput,
    ) -> FieldResult<Officer> {
        let id = uuid::Uuid::new_v4();

        let email_contact_id = ContactService::sync_contact_field(
            state,
            None,
            input.email.as_deref(),
            ContactType::Email,
        )
        .await?;
        let phone_contact_id = ContactService::sync_contact_field(
            state,
            None,
            input.phone.as_deref(),
            ContactType::Phone,
        )
        .await?;
        let nip_identifier_id = IdentifierService::sync_identifier_field(
            state,
            None,
            input.nip.as_deref(),
            IdentifierType::EmployeeIdentity,
        )
        .await?;

        let now = chrono::Utc::now();
        let am = officer::ActiveModel {
            id: Set(id),
            name: Set(input.name.clone()),
            title: Set(input.title.clone()),
            division: Set(input.division.clone()),
            email_contact_id: Set(email_contact_id),
            phone_contact_id: Set(phone_contact_id),
            nip_identifier_id: Set(nip_identifier_id),
            created_at: Set(now),
        };

        let model = <OfficerRepository as BaseRepository>::create(state, am).await?;
        let officer: Officer = model.into();

        ActivityService::log_create(state, &officer).await.ok();
        let _ = log_action_to_redis(
            &state.redis_client,
            &format!("Officer created: {}", officer.name),
        )
        .await;

        Ok(officer)
    }

    pub async fn update_officer(
        state: &AppState,
        officer_id: uuid::Uuid,
        name: Option<String>,
        title: Option<String>,
        email: Option<String>,
        phone: Option<String>,
    ) -> FieldResult<Officer> {
        let model = <OfficerRepository as BaseRepository>::find_by_id(state, officer_id)
            .await?
            .ok_or_else(|| async_graphql::Error::new("Officer not found"))?;
        let old_model = model.clone();

        let email_contact_id = match email {
            Some(val) => {
                ContactService::sync_contact_field(state, model.email_contact_id, Some(&val), ContactType::Email)
                    .await?
            }
            None => model.email_contact_id,
        };
        let phone_contact_id = match phone {
            Some(val) => {
                ContactService::sync_contact_field(state, model.phone_contact_id, Some(&val), ContactType::Phone)
                    .await?
            }
            None => model.phone_contact_id,
        };

        let am = officer::ActiveModel {
            id: Set(officer_id),
            name: Set(name.unwrap_or(model.name)),
            title: Set(title.or(model.title)),
            division: Set(model.division),
            email_contact_id: Set(email_contact_id),
            phone_contact_id: Set(phone_contact_id),
            nip_identifier_id: Set(model.nip_identifier_id),
            created_at: Set(model.created_at),
        };

        let model = <OfficerRepository as BaseRepository>::update(state, am).await?;
        let officer: Officer = model.into();
        let old_officer: Officer = old_model.into();
        ActivityService::log_update(state, &old_officer, &officer).await.ok();
        let _ = log_action_to_redis(
            &state.redis_client,
            &format!("Officer updated: {}", officer.name),
        )
        .await;

        Ok(officer)
    }

    pub async fn find_all_officers(state: &AppState) -> FieldResult<Vec<Officer>> {
        let models = <OfficerRepository as BaseRepository>::find_all(state).await?;
        Ok(models.into_iter().map(Into::into).collect())
    }

    pub async fn find_officer_by_id(state: &AppState, id: uuid::Uuid) -> FieldResult<Officer> {
        let model = <OfficerRepository as BaseRepository>::find_by_id(state, id)
            .await?
            .ok_or_else(|| async_graphql::Error::new("Officer not found"))?;
        Ok(model.into())
    }

    // ── CREATE ─────────────────────────────────────────────────────────────────

    pub async fn create_procurement(
        state: &AppState,
        admin_user: &AdminUser,
        input: CreateProcurementInput,
    ) -> FieldResult<Procurement> {
        // Resolve client_id: use input or fall back to admin's default
        let resolved_client_id = input.client_id.or(admin_user.client_id);

        // Enforce tenant isolation boundaries
        if let Some(cid) = resolved_client_id {
            if !admin_user.has_client_access(cid) {
                return Err(async_graphql::Error::new(
                    "Permission denied: client access restricted",
                ));
            }
        }

        // Validate name uniqueness within the same client (only for non-deleted records)
        if let Some(cid) = resolved_client_id {
            let existing = ProcurementRepository::find_by_client(state, cid).await?;
            if existing
                .iter()
                .any(|p| p.name == input.name && p.deleted_at.is_none())
            {
                return Err(async_graphql::Error::new(
                    "Procurement with this name already exists for the client",
                ));
            }
        }

        let id = uuid::Uuid::new_v4();
        let code = Self::generate_code(state, input.procurement_type_id).await;

        let start_date = input.start_date;
        let category = input.category.clone();
        let currency = input.currency.clone();
        let location = input.location.clone();
        let progress = input.progress;

        let materials: Vec<Material> = input
            .materials
            .unwrap_or_default()
            .into_iter()
            .map(Into::into)
            .collect();
        let upcoming_event_ids = input.upcoming_event_ids.unwrap_or_default();
        let administration_document_ids = input.administration_document_ids.unwrap_or_default();
        let milestones: Vec<Milestone> = input
            .milestones
            .unwrap_or_default()
            .into_iter()
            .map(Into::into)
            .collect();

        // Create officer inline if officer fields provided
        let officer_id = if input.officer_name.is_some() {
            let oi = super::types::CreateOfficerInput {
                name: input.officer_name.unwrap_or_default(),
                title: input.officer_title,
                division: None,
                email: input.officer_email,
                phone: input.officer_phone,
                nip: None,
            };
            Some(Self::create_officer(state, oi).await?.id)
        } else {
            input.officer_id
        };

        let priority = if let Some(p) = input.priority {
            p
        } else {
            Self::predict_priority(
                &state.redis_client,
                input.budget,
                materials.len(),
                input.deadline,
            )
            .await
        };
        let status = input.status.unwrap_or(ProcurementStatus::Draft);
        let settings = input
            .settings
            .map(|s| s.0)
            .unwrap_or_else(|| serde_json::Value::Object(serde_json::Map::new()));

        let now = chrono::Utc::now();
        let am = procurement::ActiveModel {
            id: Set(id),
            code: Set(code.clone()),
            service_provider: Set(input.service_provider),
            name: Set(input.name),
            description: Set(input.description),
            budget: Set(
                sea_orm::prelude::Decimal::from_str(input.budget.to_string().as_str())
                    .unwrap_or_default(),
            ),
            deadline: Set(input.deadline),
            start_date: Set(start_date),
            status: Set(status.into()),
            materials: Set(serde_json::to_value(materials)
                .map_err(|e| async_graphql::Error::new(format!("Serialization error: {}", e)))?),
            upcoming_event_ids: Set(serde_json::to_value(upcoming_event_ids)
                .map_err(|e| async_graphql::Error::new(format!("Serialization error: {}", e)))?),
            administration_document_ids: Set(serde_json::to_value(administration_document_ids)
                .map_err(|e| async_graphql::Error::new(format!("Serialization error: {}", e)))?),
            milestones: Set(serde_json::to_value(milestones)
                .map_err(|e| async_graphql::Error::new(format!("Serialization error: {}", e)))?),
            priority: Set(priority.into()),
            category: Set(category),
            currency: Set(currency),
            location: Set(location),
            progress: Set(progress),
            officer_id: Set(officer_id),
            client_id: Set(resolved_client_id),
            procurement_type_id: Set(input.procurement_type_id),
            procurement_form_id: Set(input.procurement_form_id),
            settings: Set(settings),
            notes: Set(input.notes),
            deleted_at: Set(None),
            created_at: Set(now),
            updated_at: Set(now),
        };

        let model = <ProcurementRepository as BaseRepository>::create(state, am).await?;
        let proc: Procurement = model.into();

        // Re-train network asynchronously
        let db_clone = state.db.clone();
        let redis_clone = state.redis_client.clone();
        rocket::tokio::spawn(async move {
            let _ = Self::train_model(&db_clone, &redis_clone).await;
        });

        ActivityService::log_create(state, &proc).await.ok();
        log_action_to_redis(
            &state.redis_client,
            &format!("Procurement created: {}", proc.name),
        )
        .await;

        Ok(proc)
    }

    // ── UPDATE ─────────────────────────────────────────────────────────────────

    pub async fn update_procurement(
        state: &AppState,
        admin_user: &AdminUser,
        id: uuid::Uuid,
        input: UpdateProcurementInput,
    ) -> FieldResult<Procurement> {
        let existing_model = <ProcurementRepository as BaseRepository>::find_by_id(state, id)
            .await?
            .ok_or_else(|| async_graphql::Error::new("Procurement not found"))?;

        if existing_model.deleted_at.is_some() {
            return Err(async_graphql::Error::new("Procurement not found"));
        }

        let existing: Procurement = existing_model.into();

        // Enforce tenant isolation boundaries on update
        if let Some(cid) = existing.client_id {
            if !admin_user.has_client_access(cid) {
                return Err(async_graphql::Error::new(
                    "Permission denied: client access restricted",
                ));
            }
        }

        // Validate name uniqueness if the name is changing
        if let Some(ref new_name) = input.name {
            if new_name != &existing.name {
                let client_id = existing.client_id;
                if let Some(cid) = client_id {
                    let client_procs = ProcurementRepository::find_by_client(state, cid).await?;
                    if client_procs
                        .iter()
                        .any(|p| p.name == *new_name && p.id != id && p.deleted_at.is_none())
                    {
                        return Err(async_graphql::Error::new(
                            "Procurement with this name already exists for the client",
                        ));
                    }
                }
            }
        }

        // Compute change description BEFORE fields are consumed
        let change_desc = {
            let mut t = FieldChange::tracker();
            if let Some(ref n) = input.name {
                t.changed("name", &existing.name, n);
            }
            t.changed_opt(
                "service_provider",
                &existing.service_provider,
                &input.service_provider,
            );
            t.changed_opt("description", &existing.description, &input.description);
            if let Some(b) = input.budget {
                t.changed_display("budget", &existing.budget, &b);
            }
            t.changed_opt_display("deadline", &existing.deadline, &input.deadline);
            if let Some(ref s) = input.status {
                t.changed_display("status", &existing.status, s);
            }
            if let Some(ref p) = input.priority {
                t.changed_display("priority", &existing.priority, p);
            }
            t.changed_opt_display("officer_id", &existing.officer_id, &input.officer_id);
            t.changed_opt("notes", &existing.notes, &input.notes);
            let changes = t.into_changes();
            if changes.is_empty() {
                String::new()
            } else {
                crate::features::activity::format_changes(&changes)
            }
        };

        let service_provider = input.service_provider.or(existing.service_provider);
        let name = input.name.unwrap_or(existing.name);
        let description = input.description.or(existing.description);
        let budget = input.budget.unwrap_or(existing.budget);
        let deadline = input.deadline.or(existing.deadline);
        let start_date = input.start_date.or(existing.start_date);
        let category = input.category.or(existing.category);
        let currency = input.currency.or(existing.currency);
        let location = input.location.or(existing.location);
        let progress = input.progress.or(existing.progress);
        let status = input.status.unwrap_or(existing.status);
        let materials = match input.materials {
            Some(m) => m.into_iter().map(Into::into).collect(),
            None => existing.materials.clone(),
        };
        let upcoming_event_ids = input
            .upcoming_event_ids
            .unwrap_or_else(|| existing.upcoming_event_ids.clone());
        let administration_document_ids = input
            .administration_document_ids
            .unwrap_or_else(|| existing.administration_document_ids.clone());
        let milestones = match input.milestones {
            Some(m) => m.into_iter().map(Into::into).collect(),
            None => existing.milestones.clone(),
        };
        // Handle officer inline: update the existing officer when officer
        // fields are provided, otherwise fall back to the given/existing id.
        let officer_id = if input.officer_name.is_some() {
            match existing.officer_id {
                Some(oid) => {
                    Some(
                        Self::update_officer(
                            state,
                            oid,
                            input.officer_name,
                            input.officer_title,
                            input.officer_email,
                            input.officer_phone,
                        )
                        .await?
                        .id,
                    )
                }
                None => {
                    let oi = super::types::CreateOfficerInput {
                        name: input.officer_name.unwrap_or_default(),
                        title: input.officer_title,
                        division: None,
                        email: input.officer_email,
                        phone: input.officer_phone,
                        nip: None,
                    };
                    Some(Self::create_officer(state, oi).await?.id)
                }
            }
        } else {
            input.officer_id.or(existing.officer_id)
        };

        let priority = match input.priority {
            Some(p) => p,
            None => {
                Self::predict_priority(&state.redis_client, budget, materials.len(), deadline).await
            }
        };

        let procurement_type_id = input.procurement_type_id.or(existing.procurement_type_id);
        let procurement_form_id = input.procurement_form_id.or(existing.procurement_form_id);
        let settings = input
            .settings
            .map(|s| s.0)
            .unwrap_or_else(|| existing.settings.clone());
        let notes = input.notes.or(existing.notes);

        let am = procurement::ActiveModel {
            id: Set(id),
            code: Set(existing.code),
            service_provider: Set(service_provider),
            name: Set(name.clone()),
            description: Set(description),
            budget: Set(
                sea_orm::prelude::Decimal::from_str(budget.to_string().as_str())
                    .unwrap_or_default(),
            ),
            deadline: Set(deadline),
            start_date: Set(start_date),
            status: Set(status.into()),
            materials: Set(serde_json::to_value(materials)
                .map_err(|e| async_graphql::Error::new(format!("Serialization error: {}", e)))?),
            upcoming_event_ids: Set(serde_json::to_value(upcoming_event_ids)
                .map_err(|e| async_graphql::Error::new(format!("Serialization error: {}", e)))?),
            administration_document_ids: Set(serde_json::to_value(administration_document_ids)
                .map_err(|e| async_graphql::Error::new(format!("Serialization error: {}", e)))?),
            milestones: Set(serde_json::to_value(milestones)
                .map_err(|e| async_graphql::Error::new(format!("Serialization error: {}", e)))?),
            priority: Set(priority.into()),
            category: Set(category),
            currency: Set(currency),
            location: Set(location),
            progress: Set(progress),
            officer_id: Set(officer_id),
            client_id: Set(existing.client_id),
            procurement_type_id: Set(procurement_type_id),
            procurement_form_id: Set(procurement_form_id),
            settings: Set(settings),
            notes: Set(notes),
            deleted_at: Set(existing.deleted_at),
            created_at: Set(existing.created_at.unwrap_or_else(chrono::Utc::now)),
            updated_at: Set(chrono::Utc::now()),
        };

        let model = <ProcurementRepository as BaseRepository>::update(state, am).await?;
        let updated: Procurement = model.into();

        let db_clone = state.db.clone();
        let redis_clone = state.redis_client.clone();
        rocket::tokio::spawn(async move {
            let _ = Self::train_model(&db_clone, &redis_clone).await;
        });

        if !change_desc.is_empty() {
            ActivityService::log(
                state,
                &updated,
                "UPDATE",
                &format!("{} updated: {}", updated.display_name(), change_desc),
            )
            .await
            .ok();
        }
        log_action_to_redis(
            &state.redis_client,
            &format!("Procurement updated: {}", updated.name),
        )
        .await;

        Ok(updated)
    }

    // ── FIND ALL ───────────────────────────────────────────────────────────────

    pub async fn find_all_procurements(
        state: &AppState,
        admin_user: &AdminUser,
    ) -> FieldResult<Vec<Procurement>> {
        let models = if admin_user.is_superadmin() {
            ProcurementRepository::find_active_all(state).await?
        } else {
            let all = ProcurementRepository::find_by_client(
                state,
                admin_user.client_id.ok_or_else(|| {
                    async_graphql::Error::new("Permission denied: no client assigned")
                })?,
            )
            .await?;
            all.into_iter()
                .filter(|p| p.deleted_at.is_none())
                .collect::<Vec<_>>()
        };

        Ok(models.into_iter().map(Into::into).collect())
    }

    // ── FIND BY ID ─────────────────────────────────────────────────────────────

    pub async fn find_procurement_by_id(
        state: &AppState,
        admin_user: &AdminUser,
        id: uuid::Uuid,
    ) -> FieldResult<Procurement> {
        let model = <ProcurementRepository as BaseRepository>::find_by_id(state, id)
            .await?
            .ok_or_else(|| async_graphql::Error::new("Procurement not found"))?;

        if model.deleted_at.is_some() {
            return Err(async_graphql::Error::new("Procurement not found"));
        }

        if let Some(cid) = model.client_id {
            if !admin_user.has_client_access(cid) {
                return Err(async_graphql::Error::new(
                    "Permission denied: client access restricted",
                ));
            }
        }

        Ok(model.into())
    }

    // ── DELETE (soft) ──────────────────────────────────────────────────────────

    pub async fn delete_procurement(
        state: &AppState,
        admin_user: &AdminUser,
        id: uuid::Uuid,
    ) -> FieldResult<Procurement> {
        let model = <ProcurementRepository as BaseRepository>::find_by_id(state, id)
            .await?
            .ok_or_else(|| async_graphql::Error::new("Procurement not found"))?;

        if model.deleted_at.is_some() {
            return Err(async_graphql::Error::new("Procurement not found"));
        }

        if let Some(cid) = model.client_id {
            if !admin_user.has_client_access(cid) {
                return Err(async_graphql::Error::new(
                    "Permission denied: client access restricted",
                ));
            }
        }

        let mut am: procurement::ActiveModel = model.into();
        let now = chrono::Utc::now();
        am.deleted_at = Set(Some(now));
        am.updated_at = Set(now);

        let result = <ProcurementRepository as BaseRepository>::update(state, am).await?;
        let deleted: Procurement = result.into();

        ActivityService::log_delete(state, &deleted).await.ok();

        Ok(deleted)
    }

    // ======================== DOCUMENTS ========================

    pub async fn find_documents_by_procurement(
        state: &AppState,
        procurement_id: uuid::Uuid,
    ) -> FieldResult<Vec<ProcurementDocument>> {
        let models = procurement_document::Entity::find()
            .filter(procurement_document::Column::ProcurementId.eq(procurement_id))
            .order_by_desc(procurement_document::Column::CreatedAt)
            .all(&state.db)
            .await?;
        Ok(models.into_iter().map(Into::into).collect())
    }

    pub async fn add_document(
        state: &AppState,
        procurement_id: uuid::Uuid,
        input: CreateProcurementDocumentInput,
    ) -> FieldResult<ProcurementDocument> {
        let exists = procurement::Entity::find()
            .filter(procurement::Column::Id.eq(procurement_id))
            .filter(procurement::Column::DeletedAt.is_null())
            .count(&state.db)
            .await?;

        if exists == 0 {
            return Err(async_graphql::Error::new("Procurement not found"));
        }

        let now = chrono::Utc::now();
        let am = procurement_document::ActiveModel {
            id: Set(uuid::Uuid::new_v4()),
            procurement_id: Set(procurement_id),
            identity: Set(input.identity.clone()),
            url: Set(input.url.clone()),
            meta: Set(input.meta.0.clone()),
            created_at: Set(now),
        };

        let model = am.insert(&state.db).await?;
        let doc: ProcurementDocument = model.into();

        ActivityService::log_create(state, &doc).await.ok();
        Ok(doc)
    }

    pub async fn delete_document(state: &AppState, id: uuid::Uuid) -> FieldResult<bool> {
        let model = procurement_document::Entity::find_by_id(id)
            .one(&state.db)
            .await?
            .ok_or_else(|| async_graphql::Error::new("Document not found"))?;

        // Delete from ImageKit if identity exists
        if let Some(file_id) = model.identity.as_deref() {
            let client = crate::services::imagekit::ImageKitClient::from_env();
            let _ = client.delete(file_id).await;
        }

        let doc: ProcurementDocument = model.into();
        procurement_document::Entity::delete_by_id(id)
            .exec(&state.db)
            .await?;

        ActivityService::log_delete(state, &doc).await.ok();
        Ok(true)
    }

    // ======================== MILESTONES ========================

    pub async fn find_milestones_by_procurement(
        state: &AppState,
        procurement_id: uuid::Uuid,
    ) -> FieldResult<Vec<ProcurementMilestone>> {
        let models = procurement_milestone::Entity::find()
            .filter(procurement_milestone::Column::ProcurementId.eq(procurement_id))
            .order_by_asc(procurement_milestone::Column::TargetDate)
            .all(&state.db)
            .await?;
        Ok(models.into_iter().map(Into::into).collect())
    }

    pub async fn add_milestone(
        state: &AppState,
        procurement_id: uuid::Uuid,
        input: CreateProcurementMilestoneInput,
    ) -> FieldResult<ProcurementMilestone> {
        let exists = procurement::Entity::find()
            .filter(procurement::Column::Id.eq(procurement_id))
            .filter(procurement::Column::DeletedAt.is_null())
            .count(&state.db)
            .await?;

        if exists == 0 {
            return Err(async_graphql::Error::new("Procurement not found"));
        }

        let now = chrono::Utc::now();
        let am = procurement_milestone::ActiveModel {
            id: Set(uuid::Uuid::new_v4()),
            procurement_id: Set(procurement_id),
            name: Set(input.name.clone()),
            description: Set(input.description.clone()),
            target_date: Set(input.target_date),
            actual_date: Set(input.actual_date),
            progress: Set(input.progress),
            status: Set(input.status.clone()),
            created_at: Set(now),
            updated_at: Set(now),
        };

        let model = am.insert(&state.db).await?;
        let ms: ProcurementMilestone = model.into();

        ActivityService::log_create(state, &ms).await.ok();

        Ok(ms)
    }

    pub async fn update_milestone(
        state: &AppState,
        id: uuid::Uuid,
        input: UpdateProcurementMilestoneInput,
    ) -> FieldResult<ProcurementMilestone> {
        let existing_model = procurement_milestone::Entity::find_by_id(id)
            .one(&state.db)
            .await?
            .ok_or_else(|| async_graphql::Error::new("Milestone not found"))?;

        let name = input.name.unwrap_or(existing_model.name.clone());
        let description = input
            .description
            .unwrap_or(existing_model.description.clone());
        let target_date = input.target_date.unwrap_or(existing_model.target_date);
        let actual_date = input.actual_date.unwrap_or(existing_model.actual_date);
        let progress = input.progress.or(existing_model.progress);
        let status = input.status.or(existing_model.status.clone());

        let now = chrono::Utc::now();
        let am = procurement_milestone::ActiveModel {
            id: Set(id),
            name: Set(name),
            description: Set(description),
            target_date: Set(target_date),
            actual_date: Set(actual_date),
            progress: Set(progress),
            status: Set(status),
            updated_at: Set(now),
            ..Default::default()
        };

        let model = am.update(&state.db).await?;
        let existing: ProcurementMilestone = existing_model.into();
        let ms: ProcurementMilestone = model.into();

        ActivityService::log_update(state, &existing, &ms)
            .await
            .ok();

        Ok(ms)
    }

    pub async fn delete_milestone(state: &AppState, id: uuid::Uuid) -> FieldResult<bool> {
        let model = procurement_milestone::Entity::find_by_id(id)
            .one(&state.db)
            .await?
            .ok_or_else(|| async_graphql::Error::new("Milestone not found"))?;

        let ms: ProcurementMilestone = model.into();
        procurement_milestone::Entity::delete_by_id(id)
            .exec(&state.db)
            .await?;

        ActivityService::log_delete(state, &ms).await.ok();
        Ok(true)
    }

    // ======================== ASSETS ========================

    pub async fn find_assets_by_procurement(
        state: &AppState,
        procurement_id: uuid::Uuid,
    ) -> FieldResult<Vec<ProcurementAsset>> {
        let models = procurement_asset::Entity::find()
            .filter(procurement_asset::Column::ProcurementId.eq(procurement_id))
            .order_by_asc(procurement_asset::Column::CreatedAt)
            .all(&state.db)
            .await?;
        Ok(models.into_iter().map(Into::into).collect())
    }

    pub async fn add_asset(
        state: &AppState,
        procurement_id: uuid::Uuid,
        input: CreateProcurementAssetInput,
    ) -> FieldResult<ProcurementAsset> {
        let exists = procurement::Entity::find()
            .filter(procurement::Column::Id.eq(procurement_id))
            .filter(procurement::Column::DeletedAt.is_null())
            .count(&state.db)
            .await?;

        if exists == 0 {
            return Err(async_graphql::Error::new("Procurement not found"));
        }

        let now = chrono::Utc::now();
        let am = procurement_asset::ActiveModel {
            id: Set(uuid::Uuid::new_v4()),
            procurement_id: Set(procurement_id),
            asset_name: Set(input.asset_name.clone()),
            specification: Set(input.specification.clone()),
            quantity: Set(input.quantity),
            unit: Set(input.unit.clone()),
            created_at: Set(now),
            updated_at: Set(now),
        };

        let model = am.insert(&state.db).await?;
        let asset: ProcurementAsset = model.into();

        ActivityService::log_create(state, &asset).await.ok();

        Ok(asset)
    }

    pub async fn update_asset(
        state: &AppState,
        id: uuid::Uuid,
        input: UpdateProcurementAssetInput,
    ) -> FieldResult<ProcurementAsset> {
        let existing_model = procurement_asset::Entity::find_by_id(id)
            .one(&state.db)
            .await?
            .ok_or_else(|| async_graphql::Error::new("Asset not found"))?;

        let asset_name = input
            .asset_name
            .unwrap_or(existing_model.asset_name.clone());
        let specification = input.specification.or(existing_model.specification.clone());
        let quantity = input.quantity.or(existing_model.quantity);
        let unit = input.unit.or(existing_model.unit.clone());

        let now = chrono::Utc::now();
        let am = procurement_asset::ActiveModel {
            id: Set(id),
            asset_name: Set(asset_name),
            specification: Set(specification),
            quantity: Set(quantity),
            unit: Set(unit),
            updated_at: Set(now),
            ..Default::default()
        };

        let model = am.update(&state.db).await?;
        let existing: ProcurementAsset = existing_model.into();
        let asset: ProcurementAsset = model.into();

        ActivityService::log_update(state, &existing, &asset)
            .await
            .ok();

        Ok(asset)
    }

    pub async fn delete_asset(state: &AppState, id: uuid::Uuid) -> FieldResult<bool> {
        let model = procurement_asset::Entity::find_by_id(id)
            .one(&state.db)
            .await?
            .ok_or_else(|| async_graphql::Error::new("Asset not found"))?;

        let asset: ProcurementAsset = model.into();
        procurement_asset::Entity::delete_by_id(id)
            .exec(&state.db)
            .await?;

        ActivityService::log_delete(state, &asset).await.ok();
        Ok(true)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_mlp_prediction() {
        let mut model = MLPWeights::new_random();
        let inputs = vec![[0.1, 0.2, 0.3], [0.8, 0.9, 0.1]];
        let targets = vec![0, 2];

        model.train(&inputs, &targets, 10, 0.1);

        let (probs, cls) = model.predict(&[0.1, 0.2, 0.3]);
        assert_eq!(probs.len(), 3);
        assert!(cls < 3);
    }
}
