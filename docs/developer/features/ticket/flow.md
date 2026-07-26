# Ticket System Flow

Technical sequence showing frontend, backend Rust, PostgreSQL, and ImageKit CDN interactions.

## Architectural Flow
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

## Creating Ticket Sequence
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

## Attachment Upload & Sync Sequence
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
