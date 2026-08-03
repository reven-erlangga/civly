# Logs Metrics Feature


These system features track application footprint and user activities:
- **System Metrics**: Reads system-level metrics such as container memory footprint by parsing Linux `/proc/self/statm` on startup.
- **Audit Logging**: Fetches temporary audit logs stored as a Redis list (`civly:actions`).
- **Activity / Audit Log**: Persistent activity log stored in the `activities` table, queryable with filters (action, entity type, date range) and pagination via `allActivitiesFiltered`.

## Audit Log Filtering

The `allActivitiesFiltered` query supports server-side filtering for a review dashboard:

| Filter | Purpose |
|--------|---------|
| `action` | Filter by action type (CREATE / UPDATE / DELETE / ...) |
| `entityType` | Filter by the entity that changed (Procurement, Milestone, ...) |
| `createdAfter` / `createdBefore` | Filter by a date/time range |

The desktop **Activity Log** page (`/logs`) uses this query with a search box and type tabs (All / Success / Info / Warning / Error). Search filters client-side across title, description, and entity; the type tabs map to server-side action filters.

