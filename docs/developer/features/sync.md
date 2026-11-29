# Offline-First Sync & Activity Indicator — Internals

User mutations are written to local SQLite first, then pushed to the backend through a durable sync queue. The activity indicator surfaces connection state, the last successful sync, and the queue history.

> Audience: developers. For end-user instructions see [Activity Indicator & Sync History](/guide/features/activity_indicator).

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

## Key Files

| File | Role |
|------|------|
| `desktop/src/shared/utils/sync/queue.util.ts` | Sync engine: save-local-then-sync, enqueue, drain |
| `desktop/src/shared/utils/sync/registry.util.ts` | `entity:action` → GraphQL mutation registry |
| `desktop/src/shared/utils/sync/fingerprint.util.ts` | Device fingerprint headers + auth header |
| `desktop/src/shared/utils/sync/storage.util.ts` | Local persistence helpers for queued items |
| `desktop/src/shared/utils/sync/gate.util.ts` | Client-side tier gate (online sync is the only gated capability) |
| `desktop/src/features/core/activity-indicator/parts/ActivityIndicator.svelte` | Status bar indicator |
| `desktop/src/features/core/activity-indicator/parts/SyncHistoryModal.svelte` | Queue history modal |
| `desktop/src/features/core/activity-indicator/stores/activity-indicator.stores.svelte.ts` | Indicator + history state |

## Core Functions

| Function | Behaviour |
|----------|-----------|
| `syncMutation()` | Save locally, sync to backend immediately, handle `TOKEN_EXPIRED` by refreshing the session |
| `enqueueAndSync()` | Queue the mutation offline, flush it when connectivity returns |
| `processSyncQueue()` | Drain the local queue, attaching an idempotency key per item |
| `registerSyncMutation()` / `lookupSyncMutation()` | Map `entity:action` to the mutation that must be replayed |
| `getDeviceHeaders()` | Builds the device fingerprint headers plus `Authorization` |
| `startSyncListener()` | Processes the queue on the browser `online` event |

## Idempotency

- Each queued item carries an `Idempotency-Key` header on replay.
- The backend extracts it in `app/src/idempotency.rs`, so a retried mutation that already succeeded returns the original result instead of inserting a duplicate row.
- Replays are therefore safe after crashes, offline periods, and token refreshes.

## Server-Side Pieces

- `app/src/graphql.rs` — `/graphql` handler plus WebSocket transport used by the client.
- `app/src/features/activity/` — activity log query backing the history view.
- `app/src/idempotency.rs` — `IdempotencyKey` header extractor.

## Related

- [Architecture overview](/developer/architecture)
- [Testing guide](/developer/testing)
