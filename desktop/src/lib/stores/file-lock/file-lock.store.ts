import { writable, get } from "svelte/store";
import type { ProjectFile } from "$lib/stores/projects/projects.svelte";
import { lockFile, unlockFile, removeFileLock, isFileLocked } from "$lib/services/file-lock.service";

/**
 * Store that coordinates locking/unlocking a file with a 6-digit PIN.
 * Holds pending plaintext during the unlock window so the doc-viewer can render.
 */
type FileLockState = {
  // The currently unlocked (decrypted) copy of the active file, if any.
  unlocked: Record<string, ProjectFile>;
};

const state = writable<FileLockState>({ unlocked: {} });

function key(projectId: string, fileName: string): string {
  return `${projectId}::${fileName}`;
}

/** Encrypt a file and mark it locked. */
export async function lockFileAction(
  projectId: string,
  file: ProjectFile,
  pin: string,
): Promise<ProjectFile> {
  const locked = await lockFile(projectId, file, pin);
  // Remove any cached plaintext for this file.
  const k = key(projectId, file.name);
  state.update((s) => {
    const next = { ...s.unlocked };
    delete next[k];
    return { unlocked: next };
  });
  return locked;
}

/** Decrypt a file for viewing; caches plaintext for the session. */
export async function unlockFileAction(
  projectId: string,
  file: ProjectFile,
  pin: string,
): Promise<ProjectFile> {
  const unlocked = await unlockFile(projectId, file, pin);
  const k = key(projectId, file.name);
  state.update((s) => ({ unlocked: { ...s.unlocked, [k]: unlocked } }));
  return unlocked;
}

/** Get the cached plaintext copy for a locked file, if it was unlocked this session. */
export function getUnlockedFile(projectId: string, fileName: string): ProjectFile | null {
  return get(state).unlocked[key(projectId, fileName)] ?? null;
}

/** Forget cached plaintext (e.g. on tab close / re-lock). */
export function forgetUnlockedFile(projectId: string, fileName: string): void {
  const k = key(projectId, fileName);
  state.update((s) => {
    const next = { ...s.unlocked };
    delete next[k];
    return { unlocked: next };
  });
}

/** Remove a file's PIN (decrypt + drop lock metadata) and clear any cache. */
export async function removePinAction(
  projectId: string,
  file: ProjectFile,
  pin: string,
): Promise<ProjectFile> {
  const unlocked = await removeFileLock(projectId, file, pin);
  const k = key(projectId, file.name);
  state.update((s) => {
    const next = { ...s.unlocked };
    delete next[k];
    return { unlocked: next };
  });
  return unlocked;
}

export { isFileLocked };

export const fileLockState = {
  state,
  lockFileAction,
  unlockFileAction,
  removePinAction,
  getUnlockedFile,
  forgetUnlockedFile,
  isFileLocked,
};
