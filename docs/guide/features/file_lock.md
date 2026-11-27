# File Lock & Encryption (Procurement Documents)

The **File Lock** feature lets you encrypt individual procurement document files with a **6-digit PIN**. It is **offline-first** and works **without a serial number / activation** because all encryption happens **client-side** (in the browser via Web Crypto).

## Why client-side?

Civly supports local-only mode (no internet) and unregistered (no serial number) devices. Because the file must remain encrypable/unlockable offline and without activation, the backend **cannot** be the source of truth for the encryption key. So:

- Encryption uses **AES-GCM (256-bit)**, key derived from your PIN via **PBKDF2** (SHA-256, 100k iterations).
- The plaintext never leaves your device, and never touches the backend.
- When licensed & online, the backend stores only the **ciphertext** — it cannot read the file.
- Default is **unencrypted**: locking is optional per file, so existing files are unaffected.

## How it works

```mermaid
flowchart TD
    A[User sets 6-digit PIN on a file] --> B[PBKDF2 derives AES-256 key]
    B --> C[Encrypt content + OCR text client-side]
    C --> D[Store ciphertext blob locally (offline)]
    D --> E[Mark file as locked]
    E --> F[Preview requires PIN]
    F -->|Correct PIN| G[Derive key again, decrypt for this session]
    F -->|Wrong PIN| H[GCM auth fails - access denied]
```

### Locking a file
1. In a procurement/project detail, click the **lock** icon next to a file.
2. Enter a **6-digit PIN**.
3. The file content (and OCR text, if any) is encrypted and the plaintext is removed from memory. The ciphertext is saved to the local offline store.

### Unlocking / previewing
1. Opening a locked file shows a PIN prompt.
2. Enter the correct PIN — the key is derived again and the content is decrypted **for that session**.
3. The plaintext is kept in memory only; it is re-encrypted/purged when the tab closes.

## Security notes

- **Forgot your PIN?** The data is unrecoverable. There is no server-side reset because the key is never stored on the server. This is the standard trade-off of end-to-end encryption.
- Each file gets a **random IV**, so encrypting the same content twice yields different ciphertext.
- The encryption envelope is: `salt(16) | iv(12) | ciphertext+tag`, base64url.

## Files

| File | Role |
|------|------|
| `desktop/src/lib/utils/crypto.util.ts` | PBKDF2 key derivation, AES-GCM encrypt/decrypt, PIN hash & validation |
| `desktop/src/lib/services/file-lock.service.ts` | `lockFile` / `unlockFile` / `verifyFilePin`, offline blob persistence |
| `desktop/src/lib/stores/file-lock/file-lock.store.ts` | Session-scoped plaintext cache + lock actions |
| `desktop/src/features/management/procurement/read/parts/ProcurementDetail.svelte` | Lock/unlock UI (6-digit PIN modal) |
| `desktop/src/features/management/procurement/read/parts/ProcurementFilePreview.svelte` | PIN gate + decrypt before preview |

## Testing

```bash
npx vitest run src/lib/utils/crypto.util.test.ts
```
Covers PIN validation, encrypt/decrypt round-trip, random IV, wrong-PIN rejection, and deterministic hashing.
