# Activation API Reference

# Activation Types & Schema

GraphQL types and database schema for the Activation & Licensing feature.

## Tier
Enum representing the application subscription tier.
- `BASIC`
- `SUBSCRIPTION`

## LicenseKey
GraphQL Object representing a license key:
- `id`: `UUID!`
- `code`: `String!`
- `status`: `String!`
- `pcName`: `String`
- `licenseeName`: `String`
- `notes`: `String`
- `deviceFingerprint`: `String`
- `firstSeenAt`: `DateTime`
- `lastSeenAt`: `DateTime`
- `lastIp`: `String`
- `lastAppVersion`: `String`
- `issuedAt`: `DateTime`
- `expiresAt`: `DateTime`
- `lastUsedAt`: `DateTime`
- `createdAt`: `DateTime!`
- `updatedAt`: `DateTime!`
- `deletedAt`: `DateTime`

## Database Schema

### license_keys
Stores generated/activated license keys.
- `id`: `UUID` (Primary Key)
- `code`: `VARCHAR(255)` (Unique)
- `status`: `VARCHAR(50)`
- `pc_name`: `VARCHAR(255)`
- `licensee_name`: `VARCHAR(255)`
- `notes`: `TEXT`
- `device_fingerprint`: `VARCHAR(255)`
- `first_seen_at`: `TIMESTAMPTZ`
- `last_seen_at`: `TIMESTAMPTZ`
- `last_ip`: `VARCHAR(45)`
- `last_app_version`: `VARCHAR(50)`
- `issued_at`: `TIMESTAMPTZ`
- `expires_at`: `TIMESTAMPTZ`
- `last_used_at`: `TIMESTAMPTZ`
- `created_at`: `TIMESTAMPTZ`
- `updated_at`: `TIMESTAMPTZ`
- `deleted_at`: `TIMESTAMPTZ`

### registered_pcs
Maps a client/device fingerprint to an active subscription.
- `id`: `UUID` (Primary Key)
- `license_key_id`: `UUID` (Foreign Key referencing `license_keys.id`)
- `device_fingerprint`: `VARCHAR(255)` (Unique)
- `pc_name`: `VARCHAR(255)`
- `last_seen_at`: `TIMESTAMPTZ`
- `created_at`: `TIMESTAMPTZ`


# Activation Queries

GraphQL queries related to licensing and activation.

## licenseKeys
Gets the list of all generated license keys.

```graphql
query {
  licenseKeys {
    id
    code
    status
    pcName
    licenseeName
    notes
    deviceFingerprint
    firstSeenAt
    lastSeenAt
    lastIp
    lastAppVersion
    issuedAt
    expiresAt
    lastUsedAt
    createdAt
  }
}
```

## licenseDetail
Gets details of a single license key by its ID.

```graphql
query {
  licenseDetail(id: "00000000-0000-0000-0000-000000000001") {
    id
    code
    status
    pcName
    licenseeName
    deviceFingerprint
    expiresAt
  }
}
```


# Activation Mutations

GraphQL mutations for client-side license activation and periodic heartbeat checks.

> [!NOTE]
> Administrative mutations such as creating, revoking, or unbinding license keys have been migrated to the REST API for integrations with client management services. See the REST API documentation section.

## activateLicense
Binds the client PC fingerprint to the provided license key. The first call permanently locks the fingerprint to the license key.

> [!IMPORTANT]
> `deviceFingerprint` and `appVersion` are no longer sent as **GraphQL arguments**.
> They are extracted **automatically by the backend** from HTTP headers:
> - **Device fingerprint**: built from `X-Machine-UUID`, `X-Motherboard-UUID`, `X-CPU-ID`, `X-System-UUID`, `X-Disk-Serial`, `X-MAC-Address`
> - **App version**: from `X-App-Version` header
> - **Client IP**: from `X-IP` header (falls back to the actual TCP socket address)

```graphql
mutation {
  activateLicense(
    code: "A1B2C3D4E5F6G7H8"
  ) {
    status
    errorCode
    license {
      id
      code
      status
      deviceFingerprint
      firstSeenAt
    }
  }
}
```

## heartbeatLicense
Checks if the license is still valid. Must be sent periodically by the client desktop application. Fails if the license has expired, is revoked, or if the device fingerprint changes.

```graphql
mutation {
  heartbeatLicense(
    code: "A1B2C3D4E5F6G7H8"
  ) {
    status
    errorCode
  }
}
```


# REST API Documentation

The administrative actions for license management (creating keys, revoking keys, and unbinding devices) are exposed via secure REST endpoints for third-party systems like a Client Management Website.

---

## Authentication

All REST endpoints require authentication via a Pre-Shared Key (static token) configured via the `CLIENT_MANAGEMENT_API_KEY` environment variable.

Specify the key via the `X-Api-Key` HTTP header:
- `X-Api-Key: <your_api_key>`

If the header is missing or incorrect, the server returns a `401 Unauthorized` response.

---

## Endpoints

### 1. Generate a License Key

Creates a new unique serial/activation key.

- **Method**: `POST`
- **Route**: `/api/activation/license`
- **Headers**:
  - `X-Api-Key: <api_key>`
  - `Content-Type: application/json`
- **Request Body Parameters**:
  - `pc_name` (String, Optional): The expected target PC name.
  - `licensee_name` (String, Optional): Name of the licensee.
  - `notes` (String, Optional): Notes or description.
  - `expires_at` (String, Optional): Expiration timestamp in RFC3339 format (e.g. `2027-12-31T23:59:59Z`).

#### Request Example (cURL)
```bash
curl -X POST http://localhost:8080/api/activation/license \
  -H "Content-Type: application/json" \
  -H "X-Api-Key: secret_client_key" \
  -d '{"pc_name": "PC-Kantor-01", "licensee_name": "Budi Santoso"}'
```

#### Response Example (JSON)
```json
{
  "success": true,
  "data": {
    "id": "9ddf1702-7930-484a-aad9-027d34a7a5ad",
    "code": "121A8D10976E1234",
    "status": "active",
    "pc_name": "PC-Kantor-01",
    "licensee_name": "Budi Santoso",
    "notes": null,
    "device_fingerprint": null,
    "first_seen_at": null,
    "last_seen_at": null,
    "last_ip": null,
    "last_app_version": null,
    "issued_at": null,
    "expires_at": null,
    "last_used_at": null,
    "created_at": "2026-06-20T16:42:54.524079Z",
    "updated_at": "2026-06-20T16:42:54.524079Z",
    "deleted_at": null
  },
  "error": null
}
```

---

### 2. Revoke a License Key

Revokes a license key, rendering it invalid for client activation and heartbeat checks.

- **Method**: `POST`
- **Route**: `/api/activation/license/<id>/revoke`
- **Headers**:
  - `X-Api-Key: <api_key>`

#### Request Example (cURL)
```bash
curl -X POST http://localhost:8080/api/activation/license/9ddf1702-7930-484a-aad9-027d34a7a5ad/revoke \
  -H "X-Api-Key: secret_client_key"
```

#### Response Example (JSON)
```json
{
  "success": true,
  "data": {
    "id": "9ddf1702-7930-484a-aad9-027d34a7a5ad",
    "code": "121A8D10976E1234",
    "status": "revoked",
    "pc_name": "PC-Kantor-01",
    "licensee_name": "Budi Santoso",
    "notes": null,
    "device_fingerprint": null,
    "first_seen_at": null,
    "last_seen_at": null,
    "last_ip": null,
    "last_app_version": null,
    "issued_at": null,
    "expires_at": null,
    "last_used_at": null,
    "created_at": "2026-06-20T16:42:54.524079Z",
    "updated_at": "2026-06-20T16:42:59.815053Z",
    "deleted_at": null
  },
  "error": null
}
```

---

### 3. Unbind a Device

Releases the bound device fingerprint from a license key, allowing it to be activated on a different device.

- **Method**: `POST`
- **Route**: `/api/activation/license/<id>/unbind`
- **Headers**:
  - `X-Api-Key: <api_key>`

#### Request Example (cURL)
```bash
curl -X POST http://localhost:8080/api/activation/license/9ddf1702-7930-484a-aad9-027d34a7a5ad/unbind \
  -H "X-Api-Key: secret_client_key"
```

#### Response Example (JSON)
```json
{
  "success": true,
  "data": {
    "id": "9ddf1702-7930-484a-aad9-027d34a7a5ad",
    "code": "121A8D10976E1234",
    "status": "active",
    "pc_name": "PC-Kantor-01",
    "licensee_name": "Budi Santoso",
    "notes": null,
    "device_fingerprint": null,
    "first_seen_at": null,
    "last_seen_at": null,
    "last_ip": null,
    "last_app_version": null,
    "issued_at": null,
    "expires_at": null,
    "last_used_at": null,
    "created_at": "2026-06-20T16:42:54.524079Z",
    "updated_at": "2026-06-20T16:42:57.387073Z",
    "deleted_at": null
  },
  "error": null
}
```


