# Developer Setup

## Prerequisites

| Tool | Version | Purpose |
|------|---------|---------|
| Rust | 1.96+ | Backend compiler |
| Node.js | 20+ | Frontend build |
| pnpm | Latest | Frontend package manager |
| Docker | Latest | Database services |
| cargo-tarpaulin | 0.37+ | Code coverage |

## Quick Start

### 1. Start Database Services

Semua layanan berjalan sebagai container Docker (Colima) yang sudah ada di port-nya masing-masing:

```bash
# PostgreSQL — database `civly`, user/password `admin`/`admin`
docker run -d --name civly-postgres \
  -e POSTGRES_USER=admin \
  -e POSTGRES_PASSWORD=admin \
  -e POSTGRES_DB=civly \
  -p 127.0.0.1:5432:5432 \
  postgres:18-alpine

# Redis — tanpa auth
docker run -d --name civly-redis \
  -p 6379:6379 \
  redis:8-alpine

# MongoDB — user/password `admin`/`admin`
docker run -d --name civly-mongo \
  -e MONGO_INITDB_ROOT_USERNAME=admin \
  -e MONGO_INITDB_ROOT_PASSWORD=admin \
  -p 27017:27017 \
  mongo:8.3
```

> Semua port tetap (5432 / 6379 / 27017). Backend dan test membaca kredensial `admin`/`admin` sebagai default, jadi tidak perlu set env manual untuk development lokal.

### 2. Configure Environment

Create `app/.env` (or set environment variables):

```bash
# Required
DATABASE_URL=postgres://admin:admin@127.0.0.1:5432/civly
REDIS_URL=redis://127.0.0.1:6379
MONGO_URI=mongodb://admin:admin@127.0.0.1:27017

# Auth (default dev values — change in production!)
JWT_SECRET=dev-jwt-secret-do-not-use-in-prod
CLIENT_MANAGEMENT_API_KEY=secret_client_key

# ImageKit (optional — for file upload)
IMAGEKIT_PUBLIC_KEY=
IMAGEKIT_PRIVATE_KEY=
IMAGEKIT_URL_ENDPOINT=

# MongoDB Database Name (default: civly)
MONGO_DATABASE=civly
```

### 3. Run Backend

```bash
cd app
cargo run
# Server starts on http://localhost:8000
# GraphQL Playground available at http://localhost:8000/graphql
```

### 4. Run Frontend (Desktop)

```bash
cd desktop
pnpm install
pnpm tauri dev
```

## Environment Variables Reference

| Variable | Default | Required | Description |
|----------|---------|----------|-------------|
| `DATABASE_URL` | — | ✅ | PostgreSQL connection string |
| `REDIS_URL` | `redis://127.0.0.1:6379` | ✅ | Redis connection string |
| `MONGO_URI` | `mongodb://localhost:27017` | ❌ | MongoDB connection string |
| `MONGO_DATABASE` | `civly` | ❌ | MongoDB database name |
| `JWT_SECRET` | `dev-jwt-secret-...` | ❌ | JWT signing secret (change in prod!) |
| `CLIENT_MANAGEMENT_API_KEY` | `secret_client_key` | ❌ | API key for REST license management |
| `IMAGEKIT_PUBLIC_KEY` | — | ❌ | ImageKit public key |
| `IMAGEKIT_PRIVATE_KEY` | — | ❌ | ImageKit private key |
| `IMAGEKIT_URL_ENDPOINT` | — | ❌ | ImageKit URL endpoint |

## Running Tests

### Prerequisites for Tests

All three Docker services must be running (PostgreSQL, Redis, MongoDB).

### Run All Tests

```bash
cd app
cargo test
```

### Run Specific Test

```bash
# Single test
cargo test test_license_lifecycle -- --nocapture

# All tests in a module
cargo test features::activation::tests

# Tests matching pattern
cargo test banner -- --nocapture
```

### Test Infrastructure

Tests use `test_helpers.rs` which provides:

```rust
use crate::test_helpers::*;

#[tokio::test]
async fn test_something() {
    // Returns None if Docker unavailable — test gracefully skips
    let Some(state) = get_test_state().await else {
        eprintln!("SKIP: no DB connection");
        return;
    };
    
    // Run migrations on test DB
    run_test_migrations(&state).await;
    
    // ... your test logic ...
}
```

### Code Coverage

```bash
cd app
cargo tarpaulin --out Html --target-dir target2
# Open html/index.html for coverage report
```

## Project Commands

### Backend

| Command | Description |
|---------|-------------|
| `cargo run` | Start development server |
| `cargo check` | Type-check without building |
| `cargo test` | Run all tests |
| `cargo tarpaulin` | Measure code coverage |
| `cargo build --release` | Build production binary |

### Frontend

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start Vite dev server |
| `pnpm build` | Build production bundle |
| `pnpm test` | Run frontend tests |
| `pnpm tauri dev` | Start Tauri desktop app |

## Docker Compose Alternative

Create `docker-compose.yml`:

```yaml
version: '3.8'
services:
  postgres:
    image: postgres:17-alpine
    environment:
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: civly
    ports: ["5432:5432"]
  redis:
    image: redis:8.2-alpine
    ports: ["6379:6379"]
  mongo:
    image: mongo:8.3
    ports: ["27017:27017"]
```
