# Company API Reference

# Company Types & DTOs

## Enums

### ContactType

Represents the type of contact information. Located in the `contact` module.

```rust
enum ContactType {
    Email,
    Phone,
    Fax,
}
```

## Output Types

### Company

The main company entity returned from queries and mutations.

| Field | Type | Description |
|-------|------|-------------|
| `id` | `UUID!` | Unique identifier |
| `code` | `String` | Company code (e.g., "NSD") |
| `name` | `String!` | Company name |
| `fullAddress` | `String` | Full physical address |
| `emailContactId` | `UUID` | Foreign key referencing the email contact record |
| `phoneContactId` | `UUID` | Foreign key referencing the phone contact record |
| `faxContactId` | `UUID` | Foreign key referencing the fax contact record |
| `email` | `Contact` | Resolved Contact details for email (with censored values) |
| `phone` | `Contact` | Resolved Contact details for phone (with censored values) |
| `fax` | `Contact` | Resolved Contact details for fax (with censored values) |
| `website` | `String` | Website URL (unencrypted, plain string) |
| `createdAt` | `DateTime` | Record creation timestamp |
| `updatedAt` | `DateTime` | Record last update timestamp |

### Contact

Contact detail with censored value. Located in the `contact` module.

| Field | Type | Description |
|-------|------|-------------|
| `id` | `UUID!` | Contact record ID |
| `censored` | `String` | Masked value (e.g., `t***@gmail.com`) |
| `encrypted` | `String` | Encrypted raw value (reserved for future use) |
| `type` | `ContactType!` | Type of contact |
| `createdAt` | `DateTime` | Record creation timestamp |

## Input Types (DTOs)

### CreateCompanyInput

Input for creating a new company.

```graphql
input CreateCompanyInput {
  code: String
  name: String!         # Required
  fullAddress: String
  email: String
  phone: String
  fax: String
  website: String
}
```

**Example:**
```graphql
mutation {
  createCompany(companyData: {
    name: "PT Nusantara Digital"
    code: "NSD"
    email: "info@nusantara.co.id"
    phone: "+6221-555-0123"
  }) {
    id
    name
  }
}
```

### UpdateCompanyInput

Input for updating an existing company. All fields are optional — only provided fields will be updated.

```graphql
input UpdateCompanyInput {
  code: String
  name: String
  fullAddress: String
  email: String
  phone: String
  fax: String
  website: String
}
```

**Example:**
```graphql
mutation {
  updateCompany(id: "uuid-here", companyData: {
    phone: "+6221-999-8888"
    website: "https://new-site.co.id"
  }) {
    id
    name
    phone {
      censored
    }
    website
    updatedAt
  }
}
```


# Company Queries

> **Authentication required**: All queries need `Authorization: Bearer <token>` and `X-PC-Fingerprint` headers.

## companies

Fetch all companies, ordered alphabetically by name.

**Query:**
```graphql
query {
  companies {
    id
    name
    code
    email {
      id
      censored
      type
    }
    phone {
      id
      censored
      type
    }
    fax {
      id
      censored
      type
    }
    website
    fullAddress
    createdAt
    updatedAt
  }
}
```

**Response:**
```json
{
  "data": {
    "companies": [
      {
        "id": "a1b2c3d4-...",
        "name": "PT Nusantara Digital",
        "code": "NSD",
        "email": {
          "id": "b0000000-...",
          "censored": "i***@nusantara.co.id",
          "type": "EMAIL"
        },
        "phone": {
          "id": "b0000000-...",
          "censored": "6221****0123",
          "type": "PHONE"
        },
        "fax": null,
        "website": "https://nusantara.co.id",
        "fullAddress": "Jl. Sudirman No. 1, Jakarta",
        "createdAt": "2026-01-15T10:30:00Z",
        "updatedAt": null
      }
    ]
  }
}
```

---

## company

Fetch a single company by its UUID.

**Arguments:**

| Argument | Type | Required | Description |
|----------|------|----------|-------------|
| `id` | `UUID!` | ✅ | The company's unique identifier |

**Query:**
```graphql
query {
  company(id: "a1b2c3d4-...") {
    id
    name
    code
    email {
      censored
    }
    phone {
      censored
    }
    website
    fullAddress
  }
}
```

**Error:** Returns `"Company not found"` if the UUID does not match any record.


# Company Feature Mutations

> **Authentication required**: All mutations need `Authorization: Bearer <token>` and `X-PC-Fingerprint` headers.

## `createCompany`

Creates a company profile and automatically creates/links censored contact records via the reusable contact trait. Supports `X-Idempotency-Key` header.

### Request
```graphql
mutation BuildCompany($data: CreateCompanyInput!) {
  createCompany(companyData: $data) {
    id
    name
    email {
      id
      censored
      type
    }
  }
}
```

### Variables
```json
{
  "data": {
    "code": "CIV-INC",
    "name": "Civly Incorporated",
    "email": "operations@civly.com",
    "phone": "+62812345678"
  }
}
```

---

## `updateCompany`

Modifies an existing company profile. Relational contact records are automatically synchronized and updated in place or deleted.

### Request
```graphql
mutation EditCompany($id: UUID!, $data: UpdateCompanyInput!) {
  updateCompany(id: $id, companyData: $data) {
    id
    name
    phone {
      censored
    }
  }
}
```

### Variables
```json
{
  "id": "e963eeab-9378-4395-88fb-97594957e8be",
  "data": {
    "name": "Civly Global Inc",
    "phone": "+1 (555) 902-1234"
  }
}
```


