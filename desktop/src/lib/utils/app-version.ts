import { getVersion } from "@tauri-apps/api/app";

declare const __APP_FALLBACK_VERSION__: string | undefined;

function fallbackVersion(): string {
  try {
    return typeof __APP_FALLBACK_VERSION__ !== "undefined" && __APP_FALLBACK_VERSION__
      ? __APP_FALLBACK_VERSION__
      : "0.0.0";
  } catch {
    return "0.0.0";
  }
}

let cached: string | null = null;
let inflight: Promise<string> | null = null;

/**
 * Single source of truth for the displayed application version. In the Tauri
 * shell this reads Cargo/tauri.conf via the OS; in browser builds it falls
 * back to the build-time version injected from package.json by Vite.
 */
export function loadAppVersion(): Promise<string> {
  if (cached) return Promise.resolve(cached);
  inflight ??= getVersion()
    .then((version) => {
      cached = version || fallbackVersion();
      return cached;
    })
    .catch(() => {
      cached = fallbackVersion();
      return cached;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export function getCachedAppVersion(): string {
  return cached ?? fallbackVersion();
}

export function formatAppVersion(version: string): string {
  return version.startsWith("v") ? version : `v${version}`;
}
