#[cfg(test)]
mod tests {
    use crate::features::activity::ActivityService;
    use crate::features::procurement::auth::AdminUser;
    use crate::features::procurement::service::ProcurementService;
    use crate::features::procurement::types::{
        CreateClientInput, CreateClientTypeInput, CreateProcurementAssetInput,
        CreateProcurementDocumentInput, CreateProcurementFormInput, CreateProcurementInput,
        CreateProcurementMilestoneInput, CreateProcurementTypeInput, ProcurementStatus,
        UpdateProcurementAssetInput, UpdateProcurementInput, UpdateProcurementMilestoneInput,
    };
    use crate::AppState;
    use sea_orm::ConnectionTrait;

    async fn get_test_state() -> Option<AppState> {
        crate::test_helpers::get_test_state().await
    }

    #[tokio::test]
    async fn test_multi_tenant_boundaries() {
        let Some(state) = get_test_state().await else { eprintln!("SKIP: infra down"); return };

        // 1. Setup Client Types and Clients
        let client_type = ProcurementService::create_client_type(
            &state,
            CreateClientTypeInput {
                name: format!("Type-{}", uuid::Uuid::new_v4()),
                description: Some("Test description".to_string()),
            },
        )
        .await
        .expect("Failed to create client type");

        let client1 = ProcurementService::create_client(
            &state,
            CreateClientInput {
                name: format!("Client-{}", uuid::Uuid::new_v4()),
                client_type_id: Some(client_type.id),
            },
        )
        .await
        .expect("Failed to create client 1");

        let client2 = ProcurementService::create_client(
            &state,
            CreateClientInput {
                name: format!("Client-{}", uuid::Uuid::new_v4()),
                client_type_id: Some(client_type.id),
            },
        )
        .await
        .expect("Failed to create client 2");

        // 2. Setup Admin Users
        let admin1_id = uuid::Uuid::new_v4();
        let backend = state.db.get_database_backend();
        state.db.execute(sea_orm::Statement::from_sql_and_values(
            backend,
            "INSERT INTO admin_users (id, username, client_id, role) VALUES ($1, $2, $3, $4)",
            [
                admin1_id.into(),
                format!("admin-{}", uuid::Uuid::new_v4()).into(),
                client1.id.into(),
                "admin".into(),
            ],
        ))
        .await
        .expect("Failed to insert admin 1");

        let admin2_id = uuid::Uuid::new_v4();
        state.db.execute(sea_orm::Statement::from_sql_and_values(
            backend,
            "INSERT INTO admin_users (id, username, client_id, role) VALUES ($1, $2, $3, $4)",
            [
                admin2_id.into(),
                format!("admin-{}", uuid::Uuid::new_v4()).into(),
                client2.id.into(),
                "admin".into(),
            ],
        ))
        .await
        .expect("Failed to insert admin 2");

        let super_id = uuid::Uuid::new_v4();
        state.db.execute(sea_orm::Statement::from_sql_and_values(
            backend,
            "INSERT INTO admin_users (id, username, client_id, role) VALUES ($1, $2, $3, $4)",
            [
                super_id.into(),
                format!("super-{}", uuid::Uuid::new_v4()).into(),
                Into::<sea_orm::Value>::into(None::<uuid::Uuid>),
                "superadmin".into(),
            ],
        ))
        .await
        .expect("Failed to insert superadmin");

        let admin1 = AdminUser {
            id: admin1_id,
            username: "admin1".to_string(),
            client_id: Some(client1.id),
            role: "admin".to_string(),
        };

        let admin2 = AdminUser {
            id: admin2_id,
            username: "admin2".to_string(),
            client_id: Some(client2.id),
            role: "admin".to_string(),
        };

        let superadmin = AdminUser {
            id: super_id,
            username: "super".to_string(),
            client_id: None,
            role: "superadmin".to_string(),
        };

        // 3. Create Procurement Type and Form
        let proc_type = ProcurementService::create_procurement_type(
            &state,
            CreateProcurementTypeInput {
                name: format!("Type-{}", uuid::Uuid::new_v4()),
                code_prefix: "TPL".to_string(),
                description: Some("Test Type".to_string()),
            },
        )
        .await
        .expect("Failed to create procurement type");

        let proc_form = ProcurementService::create_procurement_form(
            &state,
            CreateProcurementFormInput {
                name: "Test Form".to_string(),
                procurement_type_id: proc_type.id,
                schema: async_graphql::Json(serde_json::json!({
                    "fields": ["budget", "provider"]
                })),
            },
        )
        .await
        .expect("Failed to create procurement form");

        // 4. Create Procurement under Client 1 using Admin 1
        let name_val = format!("Proc-{}", uuid::Uuid::new_v4());

        let p1 = ProcurementService::create_procurement(
            &state,
            &admin1,
            CreateProcurementInput {
                service_provider: Some("Provider A".to_string()),
                name: name_val.clone(),
                description: Some("Description".to_string()),
                budget: 50000.0,
                deadline: None,
                start_date: None,
                category: None,
                currency: None,
                location: None,
                progress: None,
                priority: None,
                status: Some(ProcurementStatus::Active),
                materials: None,
                upcoming_event_ids: None,
                administration_document_ids: None,
                milestones: None,
                officer_id: None,
                officer_name: None,
                officer_title: None,
                officer_phone: None,
                officer_email: None,
                client_id: Some(client1.id),
                procurement_type_id: Some(proc_type.id),
                procurement_form_id: Some(proc_form.id),
                settings: Some(async_graphql::Json(
                    serde_json::json!({"provider": "Provider A"}),
                )),
                notes: Some("Notes".to_string()),
            },
        )
        .await
        .expect("Failed to create procurement");

        assert!(p1.code.starts_with("TPL-"));
        assert_eq!(p1.client_id, Some(client1.id));

        // 5. Test uniqueness of name within the same client
        let err_dup = ProcurementService::create_procurement(
            &state,
            &admin1,
            CreateProcurementInput {
                service_provider: Some("Provider B".to_string()),
                name: name_val.clone(),
                description: None,
                budget: 10000.0,
                deadline: None,
                start_date: None,
                category: None,
                currency: None,
                location: None,
                progress: None,
                priority: None,
                status: None,
                materials: None,
                upcoming_event_ids: None,
                administration_document_ids: None,
                milestones: None,
                officer_id: None,
                officer_name: None,
                officer_title: None,
                officer_phone: None,
                officer_email: None,
                client_id: Some(client1.id),
                procurement_type_id: None,
                procurement_form_id: None,
                settings: None,
                notes: None,
            },
        )
        .await;
        assert!(err_dup.is_err());

        // 6. Access restrictions: Admin 2 cannot see Procurement 1
        let err_access = ProcurementService::find_procurement_by_id(&state, &admin2, p1.id).await;
        assert!(err_access.is_err());

        // But Admin 1 and Superadmin can see it
        let p_admin1 = ProcurementService::find_procurement_by_id(&state, &admin1, p1.id)
            .await
            .expect("Admin 1 should access");
        assert_eq!(p_admin1.id, p1.id);

        let p_super = ProcurementService::find_procurement_by_id(&state, &superadmin, p1.id)
            .await
            .expect("Superadmin should access");
        assert_eq!(p_super.id, p1.id);

        // 7. Update Procurement (Admin 2 cannot, Admin 1 can)
        let err_update = ProcurementService::update_procurement(
            &state,
            &admin2,
            p1.id,
            UpdateProcurementInput {
                service_provider: Some("Updated Provider".to_string()),
                name: None,
                description: None,
                budget: None,
                deadline: None,
                start_date: None,
                category: None,
                currency: None,
                location: None,
                progress: None,
                status: None,
                materials: None,
                upcoming_event_ids: None,
                administration_document_ids: None,
                milestones: None,
                priority: None,
                officer_id: None,
                officer_name: None,
                officer_title: None,
                officer_phone: None,
                officer_email: None,
                procurement_type_id: None,
                procurement_form_id: None,
                settings: None,
                notes: None,
            },
        )
        .await;
        assert!(err_update.is_err());

        let p1_updated = ProcurementService::update_procurement(
            &state,
            &admin1,
            p1.id,
            UpdateProcurementInput {
                service_provider: Some("Updated Provider".to_string()),
                name: None,
                description: None,
                budget: None,
                deadline: None,
                start_date: None,
                category: None,
                currency: None,
                location: None,
                progress: None,
                status: None,
                materials: None,
                upcoming_event_ids: None,
                administration_document_ids: None,
                milestones: None,
                priority: None,
                officer_id: None,
                officer_name: None,
                officer_title: None,
                officer_phone: None,
                officer_email: None,
                procurement_type_id: None,
                procurement_form_id: None,
                settings: None,
                notes: Some("Updated notes".to_string()),
            },
        )
        .await
        .expect("Failed to update procurement");
        assert_eq!(
            p1_updated.service_provider.as_deref(),
            Some("Updated Provider")
        );
        assert_eq!(p1_updated.notes.as_deref(), Some("Updated notes"));

        // 8. Soft Delete
        let deleted = ProcurementService::delete_procurement(&state, &admin1, p1.id)
            .await
            .expect("Failed to soft delete");
        assert!(deleted.deleted_at.is_some());

        // Verify it is not returned in find_all
        let list_admin1 = ProcurementService::find_all_procurements(&state, &admin1)
            .await
            .expect("Failed to list");
        assert!(!list_admin1.iter().any(|p| p.id == p1.id));
    }

    // Helper: create a test procurement with all dependencies
    async fn create_test_procurement(
        state: &AppState,
    ) -> (uuid::Uuid, uuid::Uuid) {
        let client_type = ProcurementService::create_client_type(
            state,
            CreateClientTypeInput {
                name: format!("CT-{}", uuid::Uuid::new_v4()),
                description: None,
            },
        )
        .await
        .expect("Failed to create client type");

        let client = ProcurementService::create_client(
            state,
            CreateClientInput {
                name: format!("C-{}", uuid::Uuid::new_v4()),
                client_type_id: Some(client_type.id),
            },
        )
        .await
        .expect("Failed to create client");

        let admin_id = uuid::Uuid::new_v4();
        let backend = state.db.get_database_backend();
        state.db.execute(sea_orm::Statement::from_sql_and_values(
            backend,
            "INSERT INTO admin_users (id, username, client_id, role) VALUES ($1, $2, $3, $4)",
            [
                admin_id.into(),
                format!("adm-{}", uuid::Uuid::new_v4()).into(),
                client.id.into(),
                "admin".into(),
            ],
        ))
        .await
        .expect("Failed to insert admin");

        let admin = AdminUser {
            id: admin_id,
            username: "testadmin".to_string(),
            client_id: Some(client.id),
            role: "admin".to_string(),
        };

        let proc = ProcurementService::create_procurement(
            state,
            &admin,
            CreateProcurementInput {
                service_provider: None,
                name: format!("Proc-{}", uuid::Uuid::new_v4()),
                description: None,
                budget: 10000.0,
                deadline: None,
                start_date: None,
                category: None,
                currency: None,
                location: None,
                progress: None,
                priority: None,
                status: None,
                materials: None,
                upcoming_event_ids: None,
                administration_document_ids: None,
                milestones: None,
                officer_id: None,
                officer_name: None,
                officer_title: None,
                officer_phone: None,
                officer_email: None,
                client_id: Some(client.id),
                procurement_type_id: None,
                procurement_form_id: None,
                settings: None,
                notes: None,
            },
        )
        .await
        .expect("Failed to create procurement");

        (proc.id, client.id)
    }

    #[tokio::test]
    async fn test_document_crud() {
        let Some(state) = get_test_state().await else { eprintln!("SKIP: infra down"); return };
        let (proc_id, _client_id) = create_test_procurement(&state).await;

        // Add document
        let doc = ProcurementService::add_document(
            &state,
            proc_id,
            CreateProcurementDocumentInput {
                identity: Some("test_file_id".to_string()),
                url: "https://cdn.imagekit.io/test/contract.webp".to_string(),
                meta: async_graphql::Json(serde_json::json!({
                    "file_name": "Contract.pdf",
                    "file_size": 1024,
                    "mime_type": "application/pdf",
                })),
            },
        )
        .await
        .expect("Failed to add document");

        assert_eq!(doc.procurement_id, proc_id);

        // Find by procurement
        let docs = ProcurementService::find_documents_by_procurement(&state, proc_id)
            .await
            .expect("Failed to list documents");
        assert_eq!(docs.len(), 1);
        assert_eq!(docs[0].id, doc.id);

        // Delete
        let deleted = ProcurementService::delete_document(&state, doc.id)
            .await
            .expect("Failed to delete document");
        assert!(deleted);

        // Verify gone
        let docs_after = ProcurementService::find_documents_by_procurement(&state, proc_id)
            .await
            .expect("Failed to list");
        assert!(docs_after.is_empty());
    }

    #[tokio::test]
    async fn test_milestone_progress() {
        let Some(state) = get_test_state().await else { eprintln!("SKIP: infra down"); return };
        let (proc_id, _) = create_test_procurement(&state).await;

        // Add milestone
        let ms = ProcurementService::add_milestone(
            &state,
            proc_id,
            CreateProcurementMilestoneInput {
                name: "Planning Phase".to_string(),
                description: Some("Initial planning".to_string()),
                target_date: Some(chrono::NaiveDate::from_ymd_opt(2026, 8, 1).unwrap()),
                actual_date: None,
                progress: Some(0),
                status: Some("pending".to_string()),
            },
        )
        .await
        .expect("Failed to add milestone");

        assert_eq!(ms.name, "Planning Phase");
        assert_eq!(ms.progress, Some(0));

        // Update progress to 50%
        let ms_updated = ProcurementService::update_milestone(
            &state,
            ms.id,
            UpdateProcurementMilestoneInput {
                name: None,
                description: None,
                target_date: None,
                actual_date: None,
                progress: Some(50),
                status: Some("in_progress".to_string()),
            },
        )
        .await
        .expect("Failed to update milestone");
        assert_eq!(ms_updated.progress, Some(50));
        assert_eq!(ms_updated.status.as_deref(), Some("in_progress"));

        // Complete milestone
        let ms_complete = ProcurementService::update_milestone(
            &state,
            ms.id,
            UpdateProcurementMilestoneInput {
                name: None,
                description: None,
                target_date: None,
                actual_date: Some(Some(chrono::NaiveDate::from_ymd_opt(2026, 7, 28).unwrap())),
                progress: Some(100),
                status: Some("completed".to_string()),
            },
        )
        .await
        .expect("Failed to complete milestone");
        assert_eq!(ms_complete.progress, Some(100));
        assert!(ms_complete.actual_date.is_some());

        // Delete
        let del = ProcurementService::delete_milestone(&state, ms.id)
            .await
            .expect("Failed to delete");
        assert!(del);
    }

    #[tokio::test]
    async fn test_asset_crud() {
        let Some(state) = get_test_state().await else { eprintln!("SKIP: infra down"); return };
        let (proc_id, _) = create_test_procurement(&state).await;

        // Add asset
        let asset = ProcurementService::add_asset(
            &state,
            proc_id,
            CreateProcurementAssetInput {
                asset_name: "Server Rack".to_string(),
                specification: Some("42U, 19-inch".to_string()),
                quantity: Some(2),
                unit: Some("unit".to_string()),
            },
        )
        .await
        .expect("Failed to add asset");

        assert_eq!(asset.asset_name, "Server Rack");
        assert_eq!(asset.quantity, Some(2));

        // List by procurement
        let assets = ProcurementService::find_assets_by_procurement(&state, proc_id)
            .await
            .expect("Failed to list assets");
        assert_eq!(assets.len(), 1);

        // Update quantity
        let updated = ProcurementService::update_asset(
            &state,
            asset.id,
            UpdateProcurementAssetInput {
                asset_name: None,
                specification: None,
                quantity: Some(5),
                unit: None,
            },
        )
        .await
        .expect("Failed to update asset");
        assert_eq!(updated.quantity, Some(5));
        assert_eq!(updated.asset_name, "Server Rack"); // unchanged

        // Delete
        let del = ProcurementService::delete_asset(&state, asset.id)
            .await
            .expect("Failed to delete");
        assert!(del);

        let assets_after = ProcurementService::find_assets_by_procurement(&state, proc_id)
            .await
            .expect("Failed to list");
        assert!(assets_after.is_empty());
    }

    #[tokio::test]
    async fn test_procurement_cascade() {
        let Some(state) = get_test_state().await else { eprintln!("SKIP: infra down"); return };
        let (proc_id, _) = create_test_procurement(&state).await;

        // Add doc + milestone + asset
        let _doc = ProcurementService::add_document(
            &state,
            proc_id,
            CreateProcurementDocumentInput {
                identity: Some("Spec.pdf".to_string()),
                url: "https://cdn.test/spec.webp".to_string(),
                meta: async_graphql::Json(serde_json::json!({
                    "document_type": null,
                    "file_size": 0,
                    "mime_type": null,
                    "uploaded_by": null,
                })),
            },
        )
        .await
        .expect("Failed to add doc");

        let _ms = ProcurementService::add_milestone(
            &state,
            proc_id,
            CreateProcurementMilestoneInput {
                name: "Delivery".to_string(),
                description: None,
                target_date: None,
                actual_date: None,
                progress: None,
                status: None,
            },
        )
        .await
        .expect("Failed to add milestone");

        let _asset = ProcurementService::add_asset(
            &state,
            proc_id,
            CreateProcurementAssetInput {
                asset_name: "Router".to_string(),
                specification: None,
                quantity: None,
                unit: None,
            },
        )
        .await
        .expect("Failed to add asset");

        // Verify all exist
        assert_eq!(
            ProcurementService::find_documents_by_procurement(&state, proc_id)
                .await
                .unwrap()
                .len(),
            1
        );
        assert_eq!(
            ProcurementService::find_milestones_by_procurement(&state, proc_id)
                .await
                .unwrap()
                .len(),
            1
        );
        assert_eq!(
            ProcurementService::find_assets_by_procurement(&state, proc_id)
                .await
                .unwrap()
                .len(),
            1
        );

        // Hard delete procurement (to trigger CASCADE)
        let backend = state.db.get_database_backend();
        let _ = state.db
            .execute(sea_orm::Statement::from_sql_and_values(
                backend,
                "DELETE FROM procurements WHERE id = $1",
                [proc_id.into()],
            ))
            .await;

        // Verify cascade
        assert!(
            ProcurementService::find_documents_by_procurement(&state, proc_id)
                .await
                .unwrap()
                .is_empty()
        );
        assert!(
            ProcurementService::find_milestones_by_procurement(&state, proc_id)
                .await
                .unwrap()
                .is_empty()
        );
        assert!(ProcurementService::find_assets_by_procurement(&state, proc_id)
            .await
            .unwrap()
            .is_empty());
    }

    #[tokio::test]
    async fn test_document_invalid_procurement() {
        let Some(state) = get_test_state().await else { eprintln!("SKIP: infra down"); return };
        let fake_id = uuid::Uuid::new_v4();

        let err = ProcurementService::add_document(
            &state,
            fake_id,
            CreateProcurementDocumentInput {
                identity: Some("test.pdf".to_string()),
                url: "https://cdn.test/test.webp".to_string(),
                meta: async_graphql::Json(serde_json::json!({
                    "document_type": null,
                    "file_size": 0,
                    "mime_type": null,
                    "uploaded_by": null,
                })),
            },
        )
        .await;
        assert!(err.is_err());
        assert!(err.unwrap_err().message.contains("Procurement not found"));
    }

    #[tokio::test]
    async fn test_activity_tracking() {
        let Some(state) = get_test_state().await else { eprintln!("SKIP: infra down"); return };
        let (proc_id, _) = create_test_procurement(&state).await;

        // 1. Verify CREATE activity was logged
        let activities = ActivityService::find_by_procurement(&state, proc_id)
            .await
            .expect("Failed to fetch activities");
        assert!(
            activities
                .iter()
                .any(|a| a.action == "CREATE" && a.entity_type == "Procurement"),
            "Should have CREATE activity for procurement"
        );

        // 2. Add a document — should log CREATE
        let doc = ProcurementService::add_document(
            &state,
            proc_id,
            CreateProcurementDocumentInput {
                identity: Some("Contract.pdf".to_string()),
                url: "https://cdn.test/contract.webp".to_string(),
                meta: async_graphql::Json(serde_json::json!({
                    "document_type": "contract",
                    "file_size": 2048,
                    "mime_type": "application/pdf",
                    "uploaded_by": null,
                })),
            },
        )
        .await
        .expect("Failed to add doc");

        // 3. Add a milestone — should log CREATE
        let ms = ProcurementService::add_milestone(
            &state,
            proc_id,
            CreateProcurementMilestoneInput {
                name: "Planning".to_string(),
                description: None,
                target_date: Some(chrono::NaiveDate::from_ymd_opt(2026, 9, 1).unwrap()),
                actual_date: None,
                progress: Some(0),
                status: Some("pending".to_string()),
            },
        )
        .await
        .expect("Failed to add milestone");

        // 4. Update milestone — should log UPDATE with field changes
        let ms_updated = ProcurementService::update_milestone(
            &state,
            ms.id,
            UpdateProcurementMilestoneInput {
                name: None,
                description: None,
                target_date: None,
                actual_date: None,
                progress: Some(75),
                status: Some("in_progress".to_string()),
            },
        )
        .await
        .expect("Failed to update milestone");
        assert_eq!(ms_updated.progress, Some(75));
        assert_eq!(ms_updated.status.as_deref(), Some("in_progress"));

        // 5. Add an asset — should log CREATE
        let _asset = ProcurementService::add_asset(
            &state,
            proc_id,
            CreateProcurementAssetInput {
                asset_name: "Router".to_string(),
                specification: Some("Cisco 2960".to_string()),
                quantity: Some(3),
                unit: Some("unit".to_string()),
            },
        )
        .await
        .expect("Failed to add asset");

        // 6. Delete document — should log DELETE
        ProcurementService::delete_document(&state, doc.id)
            .await
            .expect("Failed to delete doc");

        // 7. Fetch all activities — should have all tracked events
        let activities = ActivityService::find_by_procurement(&state, proc_id)
            .await
            .expect("Failed to fetch activities");

        // Should have: 1 procurement CREATE + 1 doc CREATE + 1 milestone CREATE
        // + 1 milestone UPDATE + 1 asset CREATE + 1 doc DELETE = 6
        assert_eq!(
            activities.len(),
            6,
            "Expected 6 activities, got {}: {:?}",
            activities.len(),
            activities
                .iter()
                .map(|a| format!("{}:{}", a.entity_type, a.action))
                .collect::<Vec<_>>()
        );

        // Verify milestone UPDATE has field-level change description
        let ms_update_activity = activities
            .iter()
            .find(|a| a.entity_type == "ProcurementMilestone" && a.action == "UPDATE")
            .expect("Should have milestone UPDATE activity");
        assert!(
            ms_update_activity.description.contains("progress"),
            "Description should mention changed field 'progress': {}",
            ms_update_activity.description
        );
        assert!(
            ms_update_activity.description.contains("status"),
            "Description should mention changed field 'status': {}",
            ms_update_activity.description
        );
    }
}
