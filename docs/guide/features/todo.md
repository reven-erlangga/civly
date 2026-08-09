# Todo Feature

The Todo feature provides simple CRUD operations for personal or team task items, stored in-memory in the backend state with built-in idempotency and audit logs.

## Usage

- **Create** a todo with a title (and optional details).
- **List** all todos (with search/filter where available).
- **Update / Delete** individual items — every operation is idempotent and logged.

> [!NOTE]
> Todo data lives in backend memory; restarting the backend clears it. Use the desktop **Tasks (Milestones)** feature for persistent task tracking tied to a procurement.
