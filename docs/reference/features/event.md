# Event API Reference

# Event Types

## `Event`

The main event record type stored in PostgreSQL.

| Field | Type | Description |
|-------|------|-------------|
| `id` | `UUID` | Unique event identifier |
| `title` | `String` | Event title |
| `description` | `String` (nullable) | Optional event description |
| `eventDate` | `DateTime` | Date and time of the event (UTC) |
| `createdAt` | `DateTime` (nullable) | When the event was created |

### Example Response

```json
{
  "id": "e0000000-0000-0000-0000-000000000001",
  "title": "Procurement Deadline Q2",
  "description": "Final submission deadline for Q2 procurements",
  "eventDate": "2026-06-30T23:59:59Z",
  "createdAt": "2026-06-01T10:00:00Z"
}
```

## `CreateEventInput`

Input type for creating a new event.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `title` | `String` | Yes | Event title |
| `description` | `String` | No | Optional event description |
| `eventDate` | `DateTime` | Yes | Date and time of the event (UTC) |

### Example Input

```json
{
  "title": "Board Meeting",
  "description": "Quarterly review meeting",
  "eventDate": "2026-07-15T09:00:00Z"
}
```


# Event Queries

## `events`

Lists events with optional **month** and **year** filters. Results are ordered by `eventDate` ascending.

### Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `month` | `Int` | No | Filter by month (1–12) |
| `year` | `Int` | No | Filter by year (e.g. 2026) |

> Both parameters are optional. Omitting both returns all events.

### Request — All Events

```graphql
query ListAllEvents {
  events {
    id
    title
    description
    eventDate
    createdAt
  }
}
```

### Request — Filter by Month

```graphql
query EventsInJune {
  events(month: 6) {
    id
    title
    description
    eventDate
  }
}
```

### Request — Filter by Month and Year

```graphql
query EventsJune2026 {
  events(month: 6, year: 2026) {
    id
    title
    description
    eventDate
  }
}
```

### Request — Filter by Year Only

```graphql
query EventsIn2026 {
  events(year: 2026) {
    id
    title
    description
    eventDate
  }
}
```

### Response

```json
{
  "data": {
    "events": [
      {
        "id": "e0000000-0000-0000-0000-000000000001",
        "title": "Procurement Deadline Q2",
        "description": "Final submission deadline for Q2 procurements",
        "eventDate": "2026-06-30T23:59:59Z"
      },
      {
        "id": "e0000000-0000-0000-0000-000000000002",
        "title": "Board Meeting",
        "description": "Quarterly review meeting",
        "eventDate": "2026-06-15T09:00:00Z"
      }
    ]
  }
}
```

---

## `eventsByIds`

Fetches specific events by a list of UUIDs. Ordered by `eventDate` ascending.

### Arguments

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `ids` | `[UUID!]` | Yes | List of event UUIDs to fetch |

### Request

```graphql
query EventsByIds {
  eventsByIds(ids: [
    "e0000000-0000-0000-0000-000000000001",
    "e0000000-0000-0000-0000-000000000002"
  ]) {
    id
    title
    description
    eventDate
    createdAt
  }
}
```

### Response

```json
{
  "data": {
    "eventsByIds": [
      {
        "id": "e0000000-0000-0000-0000-000000000001",
        "title": "Procurement Deadline Q2",
        "description": "Final submission deadline for Q2 procurements",
        "eventDate": "2026-06-30T23:59:59Z",
        "createdAt": "2026-06-01T10:00:00Z"
      }
    ]
  }
}
```

### JavaScript Example

```javascript
// List events for June 2026
const res = await fetch('/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: `query { events(month: 6, year: 2026) { id title eventDate } }`
  })
});
const { data } = await res.json();
console.log('Events in June 2026:', data.events);

// List all events (no filter)
const allRes = await fetch('/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: `query { events { id title description eventDate } }`
  })
});
const allData = await allRes.json();
console.log('All events:', allData.events);
```


# Event Mutations

## `createEvent`

Creates a new event record.

### Arguments

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `input.title` | `String` | Yes | Event title |
| `input.description` | `String` | No | Optional description |
| `input.eventDate` | `DateTime` | Yes | Event date and time (UTC) |

### Request

```graphql
mutation CreateEvent {
  createEvent(input: {
    title: "Board Meeting",
    description: "Quarterly review meeting with stakeholders",
    eventDate: "2026-07-15T09:00:00Z"
  }) {
    id
    title
    description
    eventDate
    createdAt
  }
}
```

### Response

```json
{
  "data": {
    "createEvent": {
      "id": "e0000000-0000-0000-0000-000000000003",
      "title": "Board Meeting",
      "description": "Quarterly review meeting with stakeholders",
      "eventDate": "2026-07-15T09:00:00Z",
      "createdAt": "2026-06-14T12:00:00Z"
    }
  }
}
```

### Error Cases

| Error | Cause |
|-------|-------|
| Database error | PostgreSQL connection or constraint violation |

---

## Complete Workflow Example

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant DB

    Note over Client,DB: Step 1 — Create Events
    Client->>API: mutation { createEvent(title, eventDate) }
    API->>DB: INSERT INTO events
    DB-->>API: Event record
    API-->>Client: Event { id, title, eventDate }

    Note over Client,DB: Step 2 — List Events by Month
    Client->>API: query { events(month: 7, year: 2026) }
    API->>DB: SELECT ... WHERE month=7 AND year=2026
    DB-->>API: Event rows
    API-->>Client: events[]
```

### JavaScript Example

```javascript
// Step 1: Create an event
const createRes = await fetch('/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: `mutation {
      createEvent(input: {
        title: "Board Meeting",
        description: "Quarterly review",
        eventDate: "2026-07-15T09:00:00Z"
      }) {
        id title eventDate
      }
    }`
  })
});
const { data } = await createRes.json();
console.log('Created event:', data.createEvent);

// Step 2: List events for July 2026
const listRes = await fetch('/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: `query { events(month: 7, year: 2026) { id title eventDate } }`
  })
});
const listData = await listRes.json();
console.log('Events in July 2026:', listData.data.events);
```


