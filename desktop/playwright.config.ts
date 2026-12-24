import { defineConfig } from "@playwright/test";

/**
 * E2E / browsing tests for the Civly desktop app.
 *
 * These run against the SvelteKit/Vite dev server (NOT the Tauri shell) using
 * the Playwright browser. The app is offline-first, so most flows work without
 * a backend; the PHP backend (app-php, CI4) is optional except for the
 * serial `php-integration` project below.
 */
export default defineConfig({
    testDir: "./tests/e2e",
    testMatch: "**/*.spec.ts",
    fullyParallel: true,
    timeout: 30_000,
    expect: { timeout: 5_000 },
    retries: process.env.CI ? 2 : 0,
    reporter: "list",
    use: {
        // Vite binds the dev server to `localhost` (IPv6 ::1 on macOS), so the
        // base URL must use `localhost` rather than `127.0.0.1` or the browser
        // will hit ERR_CONNECTION_REFUSED.
        baseURL: process.env.E2E_BASE_URL || "http://localhost:1420",
        trace: "on-first-retry",
        video: (process.env.VIDEO as any) || (process.env.RECORD_VIDEO ? "on" : "off"),
    },
    webServer: {
        command: "pnpm dev -- --host 127.0.0.1",
        port: 1420,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
    },
    projects: [
        {
            // Spec integrasi desktop↔PHP berbagi SATU backend nyata (DB) —
            // paralel = race/timeout wizard. Wajib serial, workers: 1.
            name: "php-integration",
            testMatch: ["**/php-backend.spec.ts", "**/sweep-online.spec.ts"],
            workers: 1,
        },
        {
            // Sisanya tetap paralel penuh (mock lokal, tanpa backend bersama).
            name: "default",
            testIgnore: ["**/php-backend.spec.ts", "**/sweep-online.spec.ts"],
        },
    ],
});
