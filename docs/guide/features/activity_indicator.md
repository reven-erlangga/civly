# Activity Indicator & Sync History

## Sync Indicator

The bottom status bar shows connection state:

- **Online** — connected to the network.
- **Offline** — no connection; data is stored locally and the sync queue waits.
- **Last Synced** — timestamp of the last successful sync.

## Sync History

The **Activity Sync** panel (navigation bar) shows the sync queue history: entity, action, status (pending/success/failed), and payload.

## Offline-First Flow

```mermaid
flowchart LR
    A[User Action] --> B[Save to local SQLite]
    B --> C{Online?}
    C -->|Yes| D[Sync to backend via GraphQL]
    C -->|No| E[Queue in Sync Queue]
    E --> F{Back online?}
    F -->|Yes| D
```

Every mutation uses an **Idempotency-Key** so retries never duplicate data. When the app comes back online, the queue is processed automatically.
