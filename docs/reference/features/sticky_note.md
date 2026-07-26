# Sticky Note API Reference

# Sticky Note Types & Schema

GraphQL types and database schema for the Sticky Note feature.

## StickyNote
GraphQL Object representing a sticky note:
- `id`: `UUID!`
- `licenseKeyId`: `UUID!`
- `title`: `String!`
- `content`: `String!`
- `color`: `String` (Nullable)
- `createdAt`: `DateTime!`
- `updatedAt`: `DateTime!`

> `licenseKeyId` is extracted automatically from the JWT token. The client does not need to provide it.

## CreateStickyNoteInput
Input for creating a new sticky note (no `licenseKeyId` needed — it comes from the token):
- `title`: `String!`
- `content`: `String!`
- `color`: `String` (Optional)

## UpdateStickyNoteInput
Input for updating an existing sticky note:
- `id`: `UUID!`
- `title`: `String` (Optional)
- `content`: `String` (Optional)
- `color`: `String` (Optional)

## Database Schema

### sticky_notes
Stores individual sticky notes linked to license activations via foreign key.
- `id`: `UUID` (Primary Key)
- `license_key_id`: `UUID` (Foreign Key referencing `license_keys.id`)
- `title`: `VARCHAR(255)`
- `content`: `TEXT`
- `color`: `VARCHAR(50)`
- `created_at`: `TIMESTAMPTZ`
- `updated_at`: `TIMESTAMPTZ`


# Sticky Note Queries

GraphQL queries related to sticky notes.

## listStickyNotes
Gets all sticky notes for the authenticated license, sorted newest first. `licenseKeyId` is extracted automatically from the JWT token — no parameter needed.

```graphql
query {
  listStickyNotes(limit: 5) {
    id
    licenseKeyId
    title
    content
    color
    createdAt
    updatedAt
  }
}
```

### Parameters
- `limit`: `Int` (Optional) — maximum number of notes to return

### Authentication
Requires `Authorization: Bearer <token>` header. Returns `UNAUTHENTICATED` error if missing or invalid.
# Sticky Note Queries

GraphQL queries related to sticky notes.

## listStickyNotes
Gets all sticky notes associated with a registered activation (`licenseKeyId`), sorted newest first. Supports an optional `limit` parameter.

```graphql
query {
  listStickyNotes(
    licenseKeyId: "00000000-0000-0000-0000-000000000001",
    limit: 5
  ) {
    id
    licenseKeyId
    title
    content
    color
    createdAt
    updatedAt
  }
}
```


# Sticky Note Mutations

GraphQL mutations for creating, updating, and deleting sticky notes.

All mutations require `Authorization: Bearer <token>` header and are scoped to the authenticated license.

## createStickyNote
Creates a new sticky note. `licenseKeyId` is extracted from the JWT token automatically.

```graphql
mutation {
  createStickyNote(input: {
    title: "Project Milestone Check",
    content: "Verify structural blueprints by Monday morning.",
    color: "#ffeef8"
  }) {
    id
    licenseKeyId
    title
    content
    color
    createdAt
  }
}
```

### Parameters
- `title`: `String!` — note title
- `content`: `String!` — note content
- `color`: `String` (Optional) — hex color code

## updateStickyNote
Updates the title, content, or color of an existing sticky note. Only allowed if the note belongs to the authenticated license.

```graphql
mutation {
  updateStickyNote(input: {
    id: "00000000-0000-0000-0000-000000000010",
    title: "Updated Milestone Check",
    content: "Blueprints verified. Next step is concrete pouring.",
    color: "#eafaf1"
  }) {
    id
    title
    content
    color
    updatedAt
  }
}
```

## deleteStickyNote
Deletes an existing sticky note by its ID. Only allowed if the note belongs to the authenticated license.

```graphql
mutation {
  deleteStickyNote(id: "00000000-0000-0000-0000-000000000010")
}
```
# Sticky Note Mutations

GraphQL mutations for creating, updating, and deleting sticky notes.

## createStickyNote
Creates a new sticky note linked to a registered activation (`licenseKeyId`).

```graphql
mutation {
  createStickyNote(input: {
    licenseKeyId: "00000000-0000-0000-0000-000000000001",
    title: "Project Milestone Check",
    content: "Verify structural blueprints by Monday morning.",
    color: "#ffeef8"
  }) {
    id
    licenseKeyId
    title
    content
    color
    createdAt
  }
}
```

## updateStickyNote
Updates the title, content, or color of an existing sticky note.

```graphql
mutation {
  updateStickyNote(input: {
    id: "00000000-0000-0000-0000-000000000010",
    title: "Updated Milestone Check",
    content: "Blueprints verified. Next step is concrete pouring.",
    color: "#eafaf1"
  }) {
    id
    title
    content
    color
    updatedAt
  }
}
```

## deleteStickyNote
Deletes an existing sticky note by its ID.

```graphql
mutation {
  deleteStickyNote(id: "00000000-0000-0000-0000-000000000010")
}
```


