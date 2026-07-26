# Sticky Note Feature


The Sticky Notes feature allows users to save and organize text notes scoped to their activated license. The license is identified automatically from the JWT access token — no manual `licenseKeyId` parameter is needed.

---

## How It Works

1. Client sends `Authorization: Bearer <token>` with every sticky note request
2. The `TokenGuard` validates the JWT and the `AuthenticatedLicense` middleware extracts the `license_key_id` from the token's `sub` claim
3. All sticky note operations are scoped to that license automatically
4. Sticky notes are isolated per license — each device sees only its own notes

## Features
- **Authenticated**: All sticky note operations require a valid JWT access token.
- **Auto-Scoped**: Notes are automatically tied to the license from the token — no manual ID needed.
- **Ownership Validation**: Update and delete operations verify that the note belongs to the authenticated license.
- **Micro-Color Customization**: Notes support custom hex codes or color references.
- **Limit Control**: Retrieval can limit the number of results for faster UI rendering.

## Flow

```mermaid
graph TB
    subgraph Client
        A[Frontend App]
        B["Authorization: Bearer &lt;token&gt;"]
    end
