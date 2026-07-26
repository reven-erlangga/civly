# Civly GraphQL API Overview

Welcome to the Civly GraphQL API documentation. The backend of Civly has been migrated to GraphQL to offer a unified, type-safe interface for managing todos, companies, procurement projects, tickets, documents, and system logging/metrics.

## GraphQL Endpoint

* **URL:** `http://localhost:8080/graphql`
* **Playground:** `http://localhost:8080/graphql` (GET)
* **HTTP Method:** `POST` for queries and mutations.

### HTTP POST Request Format

```json
{
  "query": "query { todos { id title completed } }",
  "variables": {}
}
```

## Running with Docker

```bash
docker compose up --build -d
```
* **App URL:** `http://localhost:8080`
* **Documentation URL:** `http://localhost:8001`
