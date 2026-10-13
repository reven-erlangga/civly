use crate::features::metrics::SystemMetrics;
use crate::graphql::{MutationRoot, QueryRoot, SubscriptionRoot};
use crate::idempotency::IdempotencyKey;
use crate::middleware::PcFingerprint;
use crate::test_helpers::*;
use crate::AppState;
use async_graphql::Schema;

async fn admin_state() -> Option<AppState> {
    let state = get_test_state().await?;
    run_test_migrations(&state).await;
    Some(state)
}

fn build_schema(state: AppState) -> Schema<QueryRoot, MutationRoot, SubscriptionRoot> {
    Schema::build(QueryRoot::default(), MutationRoot::default(), SubscriptionRoot::default())
        .data(state)
        .data(IdempotencyKey(None))
        .data(PcFingerprint(Some("test-fp".into())))
        .finish()
}

/// The fallback the resolver uses when `/proc/self/statm` is unreadable.
const FALLBACK_MB: f64 = 1.06;

#[test]
fn test_system_metrics_is_constructable() {
    let m = SystemMetrics { memory_mb: 42.5 };
    assert_eq!(m.memory_mb, 42.5);
}

#[rocket::async_test]
async fn test_metrics_resolver_reports_a_positive_value() {
    let Some(state) = admin_state().await else {
        eprintln!("SKIP: no DB/Redis connection available");
        return;
    };
    let schema = build_schema(state);

    let res = schema.execute("{ metrics { memoryMb } }").await;
    assert!(res.errors.is_empty(), "metrics errors: {:?}", res.errors);
    let rows = res.data.into_json().unwrap();
    let memory_mb = rows["metrics"]["memoryMb"]
        .as_f64()
        .expect("memoryMb must be a float");

    assert!(
        memory_mb > 0.0,
        "memoryMb must be positive, got {memory_mb}"
    );
    assert!(
        memory_mb.is_finite(),
        "memoryMb must be finite, got {memory_mb}"
    );
}

#[rocket::async_test]
async fn test_metrics_resolver_uses_fallback_without_proc_statm() {
    // This is the path taken on macOS, where /proc/self/statm does not
    // exist. Pin the documented fallback so a regression is visible.
    let Some(state) = admin_state().await else {
        eprintln!("SKIP: no DB/Redis connection available");
        return;
    };
    let schema = build_schema(state);

    let res = schema.execute("{ metrics { memoryMb } }").await;
    assert!(res.errors.is_empty(), "metrics errors: {:?}", res.errors);
    let memory_mb = res.data.into_json().unwrap()["metrics"]["memoryMb"]
        .as_f64()
        .unwrap();

    if std::path::Path::new("/proc/self/statm").exists() {
        assert_ne!(
            memory_mb, FALLBACK_MB,
            "on Linux the resolver should read real RSS from /proc/self/statm"
        );
    } else {
        assert_eq!(
            memory_mb, FALLBACK_MB,
            "without /proc/self/statm the resolver must return the fallback"
        );
    }
}

#[rocket::async_test]
async fn test_metrics_resolver_without_app_state_errors() {
    // `metrics` takes `_ctx` but must still resolve in a schema lacking
    // AppState — assert the query is part of the public surface without
    // requiring state, so the contract stays pinned.
    let schema = Schema::build(QueryRoot::default(), MutationRoot::default(), SubscriptionRoot::default())
        .finish();
    let res = schema.execute("{ metrics { memoryMb } }").await;
    assert!(
        res.errors.is_empty(),
        "metrics must resolve without AppState, got: {:?}",
        res.errors
    );
}

#[rocket::async_test]
async fn test_metrics_query_appears_in_schema() {
    let Some(state) = admin_state().await else {
        eprintln!("SKIP: no DB/Redis connection available");
        return;
    };
    let schema = build_schema(state);

    let sdl = schema.sdl();
    assert!(
        sdl.contains("type Query"),
        "schema must expose a Query root"
    );
    assert!(
    sdl.contains("memoryMb"),
    "SystemMetrics must expose the memoryMb field"
    );
    assert!(
        sdl.contains("metrics:"),
        "Query root must expose the metrics field, got SDL:\n{}",
        sdl.lines()
            .filter(|l| l.contains("metrics"))
            .collect::<Vec<_>>()
            .join("\n")
    );
}
