# Auto-Updater API Reference

# Release Types

## `Release`

A release record stored in the `releases` table, served to the Tauri updater.

| Field | Type | Description |
|-------|------|-------------|
| `id` | `UUID` | Unique release identifier |
| `version` | `String` | Version string (e.g. `1.0.1`) |
| `notes` | `String` | Changelog / release notes (nullable) |
| `platform` | `String` | Tauri target triple (e.g. `darwin-aarch64`, `windows-x86_64`) |
| `url` | `String` | Installer download URL (GitHub Release asset, etc.) |
| `signature` | `String` | Minisign `.sig` content |
| `isActive` | `Boolean` | Whether the release is served to clients |
| `createdAt` | `DateTime` | When the release was created |
| `updatedAt` | `DateTime` | When the release was last updated |

## `CreateReleaseInput`

Input object for `createRelease`.

| Field | Type | Description |
|-------|------|-------------|
| `version` | `String` | Version string (required) |
| `notes` | `String` | Changelog (nullable) |
| `platform` | `String` | Target triple (required) |
| `url` | `String` | Installer URL (required) |
| `signature` | `String` | Minisign signature (required) |
| `isActive` | `Boolean` | Defaults to `true` when omitted |

# Release Queries

## `releases`
Fetches all releases, newest first.

### Request
```graphql
query Releases {
  releases {
    id
    version
    notes
    platform
    url
    signature
    isActive
    createdAt
    updatedAt
  }
}
```

### Response
```json
{
  "data": {
    "releases": [
      {
        "id": "r0000000-0000-0000-0000-000000000001",
        "version": "1.1.0",
        "notes": "Bug fixes",
        "platform": "darwin-aarch64",
        "url": "https://github.com/user/repo/releases/download/v1.1.0/app.dmg",
        "signature": "dW50cnVzdGVkIGNvbW1lbnQ6...",
        "isActive": true,
        "createdAt": "2026-08-02T00:00:00Z",
        "updatedAt": "2026-08-02T00:00:00Z"
      }
    ]
  }
}
```

# Release Mutations

## `createRelease`
Publishes a new release. Requires a valid token (`TokenGuard`).

### Request
```graphql
mutation CreateRelease {
  createRelease(input: {
    version: "1.1.0"
    notes: "Bug fixes"
    platform: "darwin-aarch64"
    url: "https://github.com/user/repo/releases/download/v1.1.0/app.dmg"
    signature: "dW50cnVzdGVkIGNvbW1lbnQ6..."
    isActive: true
  }) {
    id
    version
    platform
    url
    isActive
  }
}
```

### Response
```json
{
  "data": {
    "createRelease": {
      "id": "r0000000-0000-0000-0000-000000000001",
      "version": "1.1.0",
      "platform": "darwin-aarch64",
      "url": "https://github.com/user/repo/releases/download/v1.1.0/app.dmg",
      "isActive": true
    }
  }
}
```

## `deleteRelease`
Removes a release by id. Returns `true` if a row was deleted, `false` if the id did not exist.

### Request
```graphql
mutation DeleteRelease {
  deleteRelease(id: "r0000000-0000-0000-0000-000000000001")
}
```

### Response
```json
{
  "data": {
    "deleteRelease": true
  }
}
```

# Update Endpoint (Tauri)

## `GET /api/update/{target}/{current_version}`

Public endpoint consumed by `@tauri-apps/plugin-updater`. No auth required.

- `target` — Tauri target triple, e.g. `darwin-aarch64`
- `current_version` — version installed on the client

### Response — Update Available (`200`)
```json
{
  "version": "1.1.0",
  "notes": "Bug fixes",
  "pub_date": "2026-08-02T00:00:00Z",
  "platforms": {
    "darwin-aarch64": {
      "url": "https://github.com/user/repo/releases/download/v1.1.0/app.dmg",
      "signature": "dW50cnVzdGVkIGNvbW1lbnQ6..."
    }
  }
}
```

### Response — Up to Date (`204 No Content`)
No body is returned when no release is newer than `current_version`.

### Version Comparison
Dotted parts are compared numerically (`1.10.0` > `1.9.0`). Only active releases strictly newer than the client version are returned.
