# Testing Guide

## Test Infrastructure

### Shared Test Helper (`test_helpers.rs`)

Registered in `main.rs` under `#[cfg(test)]`, provides reusable test infrastructure:

```rust
use crate::test_helpers::*;
```

### Functions Provided

| Function | Description |
|----------|-------------|
| `get_test_state()` | Returns `Option<AppState>` — connects to PostgreSQL, Redis, MongoDB |
| `run_test_migrations(state)` | Runs sqlx migrations on test database |
| `get_db_url()` | Returns DATABASE_URL (env or Docker default) |
| `get_redis_url()` | Returns REDIS_URL |
| `get_mongo_uri()` | Returns MONGO_URI |
| `connect_db()` | Returns `Option<DatabaseConnection>` — lightweight DB connection |
| `insert_test_admin(state, client_id, role)` | Creates admin user for tenant tests |
| `create_test_client_type(state)` | Creates client type, returns ID |
| `create_test_client(state, client_type_id)` | Creates client, returns ID |
| `cleanup_tables(state)` | Deletes all data from all tables |

### Test Pattern

Every integration test follows this pattern:

```rust
#[tokio::test]
async fn test_something() {
    // 1. Skip gracefully if Docker services not available
    let Some(state) = get_test_state().await else {
        eprintln!("SKIP: no DB/Redis connection available");
        return;
    };
    
    // 2. Run migrations
    run_test_migrations(&state).await;
    
    // 3. Your test logic
    let result = SomeService::do_something(&state).await.expect("should succeed");
    assert_eq!(result.some_field, expected_value);
    
    eprintln!("PASS: test_something");
}
```

## Test Categories

### Unit Tests (Pure Logic)

Located inline in source files under `#[cfg(test)] mod tests { ... }`.

**Modules with unit tests:**
- `sanitize.rs` — HTML/XSS sanitization tests (10 tests)
- `upload_validator.rs` — File type + magic bytes validation (14 tests)
- `pagination.rs` — Pagination params & response tests (4 tests)
- `contact/censor.rs` — Email/phone censoring tests (6 tests)
- `identifier/service.rs` — Identifier censoring tests (2 tests)
- `ticket/service.rs` — Priority computation tests (comprehensive)

### Integration Tests (Database Required)

Located in `tests.rs` files next to feature modules. Require running PostgreSQL, Redis, MongoDB.

**Modules with integration tests:**

| Module | File | Tests | Coverage |
|--------|------|-------|----------|
| Activation | `activation/tests.rs` | License lifecycle, REST API | Full CRUD + error paths |
| Auth/Token | `auth/tests.rs` | JWT flow, refresh, edge cases | Token generation, rotation, expiration |
| Banner | `banner/tests.rs` | CRUD, meta, showOnce, schedule | All service methods |
| Procurement | `procurement/tests.rs` | Multi-tenant, documents, milestones, assets, activities | Full feature coverage |
| Company | `company/service.rs` (inline) | Create, search, update, delete | E2E flow |
| Ticket | `ticket/service.rs` (inline) | Create, update, delete | E2E flow |
| Event | `event/tests.rs` | CRUD, find_all, empty_ids | Basic + edge cases |
| Document | `document/tests.rs` | Create, find, multiple, XSS sanitization | Created + query |
| Project | `project/service.rs` (inline) | CRUD, documents, pin, share, share token | Full feature |
| StickyNote | `sticky_note/tests.rs` | CRUD, ownership, delete_all, idempotency | Ownership + edge cases |
| Search | `search/service.rs` (inline) | Empty query, company search, ticket search | Search edge cases |
| Upload | `upload/tests.rs` | Asset CRUD, not found, compress_pdf | Basic asset operations |
| Chatbot | `chatbot/tests.rs` | Seed, chat, documents | Basic MongoDB operations |
| Backup | `backup/tests.rs` | Create/restore/list, status enum | Backup lifecycle |
| Contact/Censor | `contact/censor.rs` (inline) | All censoring patterns | Unit tests |
| Logs | `logs/mod.rs` (inline) | Redis action logging | Logging infrastructure |
| Metrics | `metrics/mod.rs` (inline) | SystemMetrics struct | Basic query |
| Activity | `activity/service.rs` (inline) | Log create/update/delete, find | Activity tracking |

## Running Tests

### Quick Test

```bash
cd app
cargo test --lib -- --nocapture
```

### Single Feature

```bash
cargo test features::procurement::tests -- --nocapture
```

### Single Test Case

```bash
cargo test test_license_lifecycle -- --nocapture
```

### SQL Output

Set `RUST_LOG=sea_orm=debug` to see SQL queries:

```bash
RUST_LOG=sea_orm=debug cargo test test_banner_lifecycle -- --nocapture
```

## Code Coverage

### Installation

```bash
cargo install cargo-tarpaulin
```

### Running Coverage

```bash
cd app
cargo tarpaulin --out Html --out Xml --target-dir target2
```

### Viewing Results

- HTML report: `app/html/index.html`
- XML report: `app/cobertura.xml`

### Coverage Targets

- **Target:** 90%+ line coverage
- **Priority modules:** All service layers, security-focused modules (sanitize, upload_validator), GraphQL resolvers

## Writing New Tests

### Service Tests

```rust
#[tokio::test]
async fn test_service_name_feature() {
    let Some(state) = get_test_state().await else {
        eprintln!("SKIP: no DB connection");
        return;
    };
    run_test_migrations(&state).await;
    
    // Arrange
    let input = CreateInput { ... };
    
    // Act
    let result = SomeService::create(&state, input).await.expect("should create");
    
    // Assert
    assert_eq!(result.name, "expected");
    assert!(result.id != uuid::Uuid::nil());
    
    // Assert load
    let loaded = SomeService::find_by_id(&state, result.id).await.expect("should find");
    assert_eq!(loaded.id, result.id);
}
```

### Error Path Tests

```rust
#[tokio::test]
async fn test_service_not_found() {
    let Some(state) = get_test_state().await else { return; };
    run_test_migrations(&state).await;
    
    let fake_id = uuid::Uuid::new_v4();
    let result = SomeService::find_by_id(&state, fake_id).await;
    assert!(result.is_err(), "Non-existent entity should error");
}

#[tokio::test]
async fn test_service_duplicate() {
    let Some(state) = get_test_state().await else { return; };
    run_test_migrations(&state).await;
    
    // Create first
    SomeService::create(&state, input.clone()).await.expect("first should succeed");
    
    // Duplicate should fail
    let dup = SomeService::create(&state, input).await;
    assert!(dup.is_err(), "Duplicate should be rejected");
}
```
