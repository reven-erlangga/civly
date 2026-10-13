//! Tests for the Redis cache service.

use crate::services::redis::CacheClient;
use crate::services::redis::cache::CacheError;

#[test]
fn test_key_for_query() {
    assert_eq!(CacheClient::key_for_query("company", &[]), "company:list:all");
    assert_eq!(
        CacheClient::key_for_query("company", &[("status", "active"), ("page", "1")]),
        "company:list:status=active,page=1"
    );
}

#[test]
fn test_key_for_id() {
    assert_eq!(CacheClient::key_for_id("company", "abc"), "company:id:abc");
}

#[test]
fn test_cache_error_display() {
    assert_eq!(CacheError::Connection("e".into()).to_string(), "Connection error: e");
    assert_eq!(CacheError::Serialization("e".into()).to_string(), "Serialization error: e");
    assert_eq!(CacheError::Redis("e".into()).to_string(), "Redis error: e");
}

#[tokio::test]
async fn test_cache_roundtrip() {
    let Some(state) = crate::test_helpers::get_test_state().await else { eprintln!("SKIP"); return };
    let cache = &state.cache;
    let key = format!("test:roundtrip:{}", uuid::Uuid::new_v4());

    // Miss initially
    let cached: Option<String> = cache.get(&key).await;
    assert!(cached.is_none());

    // Set + get
    cache.set(&key, &"hello".to_string(), Some(60)).await.expect("set");
    let got: String = cache.get(&key).await.expect("get");
    assert_eq!(got, "hello");

    // get_or_set uses cache on hit
    let via_cache = cache.get_or_set(&key, 60, || async { Ok::<String, _>("db-value".into()) }).await.unwrap();
    assert_eq!(via_cache, "hello");

    // get_or_set fetches on miss
    let key2 = format!("test:miss:{}", uuid::Uuid::new_v4());
    let fetched = cache.get_or_set(&key2, 60, || async { Ok::<String, _>("from-db".into()) }).await.unwrap();
    assert_eq!(fetched, "from-db");

    // delete
    cache.delete(&key).await.expect("delete");
    let after: Option<String> = cache.get(&key).await;
    assert!(after.is_none());
    eprintln!("PASS: test_cache_roundtrip");
}
