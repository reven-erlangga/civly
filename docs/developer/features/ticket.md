# Ticket Developer Docs

The Ticket feature implements a support ticketing system with paginated lists, sorting, filters, status transitions, automatic priority clustering, and asset-based attachments. It follows a **NestJS-style architecture** with clear separation of concerns (Controller → Service → Database).

## Architecture

```mermaid
graph LR
    subgraph Controller
        A[TicketQuery] --> B[TicketService]
        C[TicketMutation] --> B
    end
    subgraph Service
        B --> D[(PostgreSQL)]
        B --> E[Priority Clustering]
        B --> F[HasAttachments Trait]
    end
    subgraph Asset System
        F --> G[Assets Table]
        G --> H[ImageKit Uploads]
    end
```

## Module Structure

| File | Role | Description |
|------|------|-------------|
| `src/features/ticket/types.rs` | Types & Trait | Enums, Ticket model, DTOs, HasAttachments trait, Paginable impl |
| `src/features/ticket/service.rs` | Business Logic | CRUD operations, priority clustering, attachment sync, tests |
| `src/features/ticket/controller.rs` | GraphQL Resolvers | Query and Mutation resolvers delegating to TicketService |

## Data Flow

### Complete Ticket Lifecycle

```mermaid
graph TD
    A[Client fills form] --> B[createTicket mutation]
    B --> C{Priority provided?}
    C -- No --> D[Auto-cluster: compute_priority]
    C -- Yes --> E[Use provided priority]
    D --> F[Ticket saved to DB]
    E --> F
    F --> G{Has attachments?}
    G -- No --> H[Return ticket]
    G -- Yes --> I[Upload each file to ImageKit]
    I --> J{Upload success?}
    J -- Yes --> K[createAsset per file]
    K --> L[syncTicketAttachments with all UUIDs]
    L --> H
    J -- No --> M[Show error alert + retry failed uploads]
    M --> N[Attach successful files only]
    N --> H
```

### Creating a Ticket (Step 1)

```mermaid
sequenceDiagram
    participant Client
    participant Controller
    participant Service
    participant Cluster as Priority Clustering
    participant DB as PostgreSQL

    Client->>Controller: createTicket(input)
    Controller->>Service: create(pool, input)
    alt Priority not provided
        Service->>Cluster: compute_priority(title, description)
        Cluster-->>Service: TicketPriority (Low/Medium/High/Critical)
    end
    Service->>DB: INSERT INTO tickets
    DB-->>Service: Ticket record (id returned)
    Service-->>Controller: Ticket
    Controller-->>Client: Ticket { id, title, status, priority }
```

### Attaching Files (Step 2 — After Ticket Created)

```mermaid
sequenceDiagram
    participant Client
    participant IK as ImageKit CDN
    participant GQL as GraphQL API
    participant DB as PostgreSQL

    Note over Client: Ticket already created, now attaching files
    loop For each file
        Client->>GQL: query uploadAuth
        GQL-->>Client: { token, signature, expire, publicKey }
        Client->>IK: Direct upload file
        alt Upload success
            IK-->>Client: { fileId, url, name, filePath }
            Client->>GQL: mutation createAsset(name, filePath, fileSize, mimeType)
            GQL->>DB: INSERT INTO assets
            DB-->>GQL: Asset { id: UUID }
            GQL-->>Client: Asset UUID saved
        else Upload fails
            IK-->>Client: Error response
            Note over Client: Show error alert, mark file as failed
        end
    end
    Client->>GQL: mutation syncTicketAttachments(ticketId, [uuid1, uuid2, ...])
    GQL->>DB: UPDATE tickets SET attachment_asset_ids = UUID[]
    DB-->>GQL: Updated ticket
    GQL-->>Client: Ticket { attachments { id, name, filePath, mimeType } }
```

### Error Handling

If any attachment upload fails:
1. **Ticket is already saved** — user doesn't lose their report
2. **Failed files** are flagged with an error alert to the user
3. **Successful files** are still attached via `syncTicketAttachments`
4. User can **retry** failed uploads later from the ticket detail page

## Priority Clustering Algorithm

The `compute_priority` function uses keyword-based scoring to auto-assign priority:

| Keyword Weight | Keywords |
|---------------|----------|
| **Critical (+3 each)** | emergency, critical, down, crash, security, data loss, outage, hacked |
| **High (+1 each)** | urgent, important, slow, broken, fail, error, bug, timeout, blocked |

**Score → Priority mapping:**

| Score | Priority |
|-------|----------|
| ≥5 | Critical |
| 3–4 | High |
| 1–2 | Medium |
| 0 | Low |

If `priority` is explicitly provided in the input, the clustering algorithm is skipped.

## HasAttachments Trait

Mirrors the `Contactable` pattern from the contact module. Any entity can implement `HasAttachments` to gain standard attachment management:

- `attachment_ids()` — get current asset UUID list
- `set_attachment_ids(ids)` — replace all attachments
- `add_attachment(id)` — add single asset (dedup)
- `remove_attachment(id)` — remove single asset

The `attachments` GraphQL field resolves the full asset records from the `assets` table.

## Key Capabilities

- **Auto Priority**: Keyword-based clustering auto-assigns Low/Medium/High/Critical.
- **Asset Attachments**: Uses `UUID[]` column referencing asset records — no direct file URLs.
- **Filtering & Search**: Status, priority, title search, and creator filters.
- **Sorting**: Multi-column sorting (e.g., `-created_at` for newest first).
- **Pagination**: Skip/limit pagination with total count metadata.


## System Flow Diagrams

# Ticket Attachment Flow

Complete guide for creating tickets and attaching files through the GraphQL API.

## Flow Overview

```mermaid
graph TD
    A[User fills ticket form] --> B[createTicket mutation]
    B --> C{Priority provided?}
    C -- No --> D[Auto-cluster priority]
    C -- Yes --> E[Use provided priority]
    D --> F[Ticket saved to DB]
    E --> F
    F --> G{Has attachments?}
    G -- No --> H[Done]
    G -- Yes --> I[For each file: uploadFile mutation]
    I --> J{All uploads success?}
    J -- Yes --> K[Collect all asset UUIDs]
    K --> L[syncTicketAttachments]
    L --> H
    J -- Some failed --> M[Show error alert for failed files]
    M --> N[Attach successful files only]
    N --> H
```

## Step-by-Step Sequence

```mermaid
sequenceDiagram
    participant Client as Frontend
    participant GQL as GraphQL API
    participant IK as ImageKit CDN
    participant DB as PostgreSQL

    Note over Client,DB: Step 1: Create Ticket
    Client->>GQL: createTicket(title, description)
    GQL->>DB: INSERT INTO tickets
    DB-->>GQL: Ticket { id }
    GQL-->>Client: ticketId saved

    Note over Client,IK: Step 2: Upload Each File (via GraphQL)
    loop For each file
        Client->>GQL: uploadFile(fileBase64, fileName, mimeType)
        GQL->>GQL: Decode base64
        GQL->>IK: POST to ImageKit (server-side)
        alt Upload success
            IK-->>GQL: { filePath }
            GQL->>DB: INSERT INTO assets
            DB-->>GQL: Asset { id: UUID }
            GQL-->>Client: Asset UUID
        else Upload fails
            GQL-->>Client: Error
            Note over Client: Track failed file
        end
    end

    Note over Client,DB: Step 3: Sync Attachments
    Client->>GQL: syncTicketAttachments(ticketId, [uuid1, uuid2, ...])
    GQL->>DB: UPDATE tickets SET attachment_asset_ids
    DB-->>GQL: Ticket updated
    GQL-->>Client: Ticket { attachments { ... } }
```

## GraphQL-Only Upload (No Client ImageKit SDK)

The `uploadFile` mutation handles everything server-side:

1. Client encodes file as base64
2. Sends base64 to GraphQL mutation
3. Backend uploads to ImageKit
4. Backend creates asset record
5. Returns Asset with UUID

```mermaid
graph LR
    A[Client] -->|base64 file| B[uploadFile mutation]
    B -->|decode| C[reqwest POST to ImageKit]
    C -->|filePath| D[INSERT INTO assets]
    D -->|UUID| E[Return Asset]
```

## Error Handling

```mermaid
graph TD
    A[Upload 3 files] --> B{File 1}
    B -- Success --> C[UUID 1 collected]
    B -- Fails --> D[Error alert: file1.png]
    E{File 2} --> F[UUID 2 collected]
    G{File 3} --> H[Error alert: file3.png]
    C --> I[syncTicketAttachments with UUID1, UUID2]
    F --> I
    D --> J[User can retry later from ticket detail]
    H --> J
```

| Scenario | Behavior |
|----------|----------|
| All files succeed | All attached, no alerts |
| Some files fail | Successful ones attached, error alert shows failed file names |
| All files fail | Ticket still saved, error alert for all files, retry from detail page |
| No attachments | Ticket created, skip upload step |
