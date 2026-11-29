/**
 * Runtime detection shared by features that can run in two shells: the Tauri
 * desktop webview (real IPC + filesystem) and a plain browser (`pnpm dev`,
 * Playwright, agentic e2e). Browser mode has no `__TAURI_INTERNALS__`, so any
 * `invoke` would throw "Cannot read properties of undefined (reading 'invoke')".
 */
export function isTauriRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof (window as unknown as { __TAURI_INTERNALS__?: unknown })
      .__TAURI_INTERNALS__ !== "undefined"
  );
}
