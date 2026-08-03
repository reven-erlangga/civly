import type { ProjectFile } from "$lib/stores/projects.svelte";
import { saveLocalOnly, getLocalPreference } from "@shared/utils/sync.util";
import { encryptWithPin, decryptWithPin, hashPin } from "$lib/utils/crypto.util";

/**
 * Lock / unlock file content with client-side encryption (offline-first).
 *
 * - `lockFile`: encrypts `content` and `ocrText` into envelopes and clears the
 *   plaintext fields from the in-memory object. Plaintext is never persisted.
 * - `unlockFile`: decrypts the envelopes back into `content`/`ocrText`.
 * - Blobs are also mirrored to local preferences (offline store) keyed by
 *   project + filename so they survive reloads.
 */

function blobKey(projectId: string, fileName: string): string {
  return `encrypted_blob_${projectId}::${fileName}`;
}

/** Encrypt a file's content with a PIN and persist the ciphertext blob. */
export async function lockFile(
  projectId: string,
  file: ProjectFile,
  pin: string,
): Promise<ProjectFile> {
  const updated: ProjectFile = { ...file, encrypted: true };
  if (file.content) {
    updated.encryptedContent = await encryptWithPin(pin, file.content);
  }
  if (file.ocrText) {
    updated.encryptedOcr = await encryptWithPin(pin, file.ocrText);
  }
  // Remove plaintext from memory immediately.
  updated.content = undefined;
  updated.ocrText = undefined;

  // Persist the ciphertext blob offline.
  const pinHash = await hashPin(pin);
  await saveLocalOnly(
    blobKey(projectId, file.name),
    JSON.stringify({
      pinHash,
      encryptedContent: updated.encryptedContent ?? null,
      encryptedOcr: updated.encryptedOcr ?? null,
    }),
  );
  return updated;
}

/** Decrypt a locked file given the correct PIN. Returns a new file object. */
export async function unlockFile(
  projectId: string,
  file: ProjectFile,
  pin: string,
): Promise<ProjectFile> {
  // Load blob (prefer in-memory envelope, fall back to persisted blob).
  let envelope = {
    encryptedContent: file.encryptedContent ?? null,
    encryptedOcr: file.encryptedOcr ?? null,
  };
  if (!file.encryptedContent) {
    const raw = await getLocalPreference(blobKey(projectId, file.name));
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        envelope = {
          encryptedContent: parsed.encryptedContent ?? null,
          encryptedOcr: parsed.encryptedOcr ?? null,
        };
      } catch {}
    }
  }

  const updated: ProjectFile = { ...file, encrypted: true };
  if (envelope.encryptedContent) {
    updated.content = await decryptWithPin(pin, envelope.encryptedContent);
  }
  if (envelope.encryptedOcr) {
    updated.ocrText = await decryptWithPin(pin, envelope.encryptedOcr);
  }
  // Keep envelopes so the object stays encrypted when persisted elsewhere.
  updated.encryptedContent = envelope.encryptedContent ?? undefined;
  updated.encryptedOcr = envelope.encryptedOcr ?? undefined;
  return updated;
}

/** Verify a PIN against the persisted blob hash for a locked file. */
export async function verifyFilePin(
  projectId: string,
  fileName: string,
  pin: string,
): Promise<boolean> {
  const raw = await getLocalPreference(blobKey(projectId, fileName));
  if (!raw) return false;
  try {
    const parsed = JSON.parse(raw);
    const hash = await hashPin(pin);
    return parsed.pinHash === hash;
  } catch {
    return false;
  }
}

/** Check whether a file is locked (has encryption metadata). */
export function isFileLocked(file: ProjectFile): boolean {
  return file.encrypted === true || !!file.encryptedContent;
}
