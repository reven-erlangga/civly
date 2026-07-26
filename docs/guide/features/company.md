# Company Feature


The Company feature manages company organisational profiles with automatic contact privacy protection. It follows a **NestJS-style architecture** with clear separation of concerns, and uses a reusable Contact trait mapping system.

## Architecture

```mermaid
graph LR
    subgraph Controller
        A[CompanyQuery] --> B[CompanyService]
        C[CompanyMutation] --> B
    end
    subgraph Service
        B --> D[(PostgreSQL)]
        B --> E[(Redis Cache)]
        B --> F[ContactService]
    end
    subgraph Contact System
        F --> G[CensorService]
        G --> H[Contacts Table]
    end
```

## Module Structure

| File/Directory | Role | Description |
|------|------|-------------|
| `src/features/company/` | Company Module | Contains DTOs, Service and Controllers for Company management |
| `src/features/contact/` | Contact Module | Shared reusable contact management service, DTOs, and CensorService |

## Data Flow

### Creating a Company

```mermaid
sequenceDiagram
    participant Client
    participant Controller
    participant Service
    participant ContactService as ContactService
    participant DB as PostgreSQL
    participant Redis
    participant Censor as CensorService

    Client->>Controller: createCompany(input)
    Controller->>Service: create(pool, redis, key, input)
    Service->>Redis: Check idempotency key
    alt Key exists
        Redis-->>Service: Return cached Company
    else Key not found
        Service->>ContactService: sync_all(input)
        ContactService->>Censor: Censor raw email, phone, fax
        Censor-->>ContactService: Censored values
        ContactService->>DB: INSERT INTO contacts
        ContactService-->>Service: Return email, phone, fax contact UUIDs
        Service->>DB: INSERT INTO companies with contact FKs
        Service->>Redis: Cache result (TTL: 24h)
        Service->>Redis: Log action
    end
    Service-->>Controller: Company
    Controller-->>Client: Company (GraphQL response)
```

## Key Capabilities

- **Authentication Required**: All company queries and mutations require a valid JWT access token. Send `Authorization: Bearer <token>` and `X-PC-Fingerprint` headers.
- **Contact Trait Mapping**: A reusable `Contactable` trait in `ContactService` handles the automatic processing of contact records. Any entity can implement this trait to auto-create and link contact UUIDs.
- **Privacy & Censoring**: Sensitive contact records are transparently masked (censored) inside the database:
    - Email: `test@gmail.com` → `t***@gmail.com`
    - Phone: `+62812345678` → `6281****5678`
- **Idempotency**: Supports double-submit protection using Redis cache keys via the `X-Idempotency-Key` header.
- **Partial Updates**: The `updateCompany` mutation only overwrites fields that are provided; others are preserved.

## Quick Example

### Create a Company

```graphql
mutation {
  createCompany(companyData: {
    name: "PT Nusantara Digital"
    code: "NSD"
    email: "info@nusantara.co.id"
    phone: "+6221-555-0123"
    website: "https://nusantara.co.id"
    fullAddress: "Jl. Sudirman No. 1, Jakarta"
  }) {
    id
    name
    code
    email {
      id
      censored
      type
    }
    createdAt
  }
}
```

### Query All Companies

```graphql
query {
  companies {
    id
    name
    code
    email {
      censored
      type
    }
    phone {
      censored
      type
    }
    fax {
      censored
      type
    }
    website
  }
}
```
