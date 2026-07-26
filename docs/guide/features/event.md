# Event Feature


The Event feature manages a global catalog of events (e.g. upcoming procurement milestones, deadlines, meetings). Events can be queried with optional **month** and **year** filters to retrieve calendar-style listings.

## Architecture

```mermaid
graph LR
    subgraph Controller
        A[EventQuery] --> B[EventService]
        C[EventMutation] --> B
    end
    subgraph Service
        B --> D[(PostgreSQL)]
    end
    subgraph Consumers
        E[Procurement] -.->|upcoming_event_ids| A
    end
```

## Module Structure

| File | Role | Description |
|------|------|-------------|
| `src/features/event/types.rs` | Types | `Event` model, `CreateEventInput` DTO |
| `src/features/event/service.rs` | Business Logic | CRUD operations, month/year filtering, `Eventable` trait |
| `src/features/event/mod.rs` | GraphQL Resolvers | `EventQuery` and `EventMutation` delegating to `EventService` |

## Data Flow

### List Events (with filters)

```mermaid
sequenceDiagram
    participant Client
    participant GQL as GraphQL API
    participant SVC as EventService
    participant DB as PostgreSQL

    Client->>GQL: query { events(month: 6, year: 2026) }
    GQL->>SVC: find_all(pool, Some(6), Some(2026))
    SVC->>DB: SELECT ... WHERE EXTRACT(MONTH)=6 AND EXTRACT(YEAR)=2026
    DB-->>SVC: Event rows
    SVC-->>GQL: Vec<Event>
    GQL-->>Client: events[]
```

### Create Event

```mermaid
sequenceDiagram
    participant Client
    participant GQL as GraphQL API
    participant SVC as EventService
    participant DB as PostgreSQL

    Client->>GQL: mutation { createEvent(input: { title, eventDate }) }
    GQL->>SVC: create(pool, input)
    SVC->>DB: INSERT INTO events
    DB-->>SVC: Event row
    SVC-->>GQL: Event
    GQL-->>Client: Event { id, title, eventDate }
```

## Integration with Procurement

Procurements reference events via `upcoming_event_ids` (UUID array). This allows procurement records to track which events are upcoming and relevant to their timeline.

## Key Capabilities

- **Calendar Listing**: Query events by `month` and/or `year` for calendar views.
- **Fetch by IDs**: Retrieve specific events by a list of UUIDs.
- **Create Event**: Create new events with title, description, and date.
- **Eventable Trait**: Trait for other entities to expose their event IDs.
