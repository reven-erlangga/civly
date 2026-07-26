# Aliran Sistem Tiket

Alur sequence diagram teknis interaksi frontend, backend Rust, PostgreSQL, dan ImageKit CDN.

## Aliran Arsitektur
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

## Urutan Pembuatan Tiket
```mermaid
sequenceDiagram
    participant Client
    participant Controller
    participant Service
    participant Cluster as Priority Clustering
    participant DB as PostgreSQL

    Client->>Controller: createTicket(input)
    Controller->>Service: create(pool, input)
    alt Priority tidak ditentukan
        Service->>Cluster: compute_priority(title, description)
        Cluster-->>Service: TicketPriority (Low/Medium/High/Critical)
    end
    Service->>DB: INSERT INTO tickets
    DB-->>Service: Ticket record (id returned)
    Service-->>Controller: Ticket
    Controller-->>Client: Ticket { id, title, status, priority }
```

## Urutan Upload & Sinkronisasi File
```mermaid
sequenceDiagram
    participant Client
    participant IK as ImageKit CDN
    participant GQL as GraphQL API
    participant DB as PostgreSQL

    Note over Client: Tiket sudah dibuat, sekarang melampirkan file
    loop Untuk setiap file
        Client->>GQL: query uploadAuth
        GQL-->>Client: { token, signature, expire, publicKey }
        Client->>IK: Direct upload file
        alt Upload sukses
            IK-->>Client: { fileId, url, name, filePath }
            Client->>GQL: mutation createAsset(name, filePath, fileSize, mimeType)
            GQL->>DB: INSERT INTO assets
            DB-->>GQL: Asset { id: UUID }
            GQL-->>Client: Asset UUID disimpan
        else Upload gagal
            IK-->>Client: Error response
            Note over Client: Tampilkan pesan error, tandai file gagal
        end
    end
    Client->>GQL: mutation syncTicketAttachments(ticketId, [uuid1, uuid2, ...])
    GQL->>DB: UPDATE tickets SET attachment_asset_ids = UUID[]
    DB-->>GQL: Tiket diperbarui
    GQL-->>Client: Tiket { attachments { id, name, filePath, mimeType } }
```
