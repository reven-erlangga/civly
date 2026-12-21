import { getVersion } from "@tauri-apps/api/app";
import pkg from "../../../package.json";

let cached: string | null = null;
let inflight: Promise<string> | null = null;

/**
 * Single source of truth for the displayed application version. In the Tauri
 * shell this reads Cargo/tauri.conf via the OS; in browser builds it falls
 * back to package.json so tests and web previews still show the real version.
 */
export function loadAppVersion(): Promise<string> {
  if (cached) return Promise.resolve(cached);
  inflight ??= getVersion()
    .then((version) => {
      cached = version || pkg.version;
      return cached;
    })
    .catch(() => {
      cached = pkg.version;
      return cached;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export function getCachedAppVersion(): string {
  return cached ?? pkg.version;
}

export function formatAppVersion(version: string): string {
  return version.startsWith("v") ? version : `v${version}`;
}
