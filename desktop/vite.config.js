import { defineConfig } from "vite";
import { readFileSync } from "node:fs";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { visualizer } from "rollup-plugin-visualizer";

const host = process.env.TAURI_DEV_HOST;

// Wrap tailwind plugin to only transform real CSS files, not virtual Svelte style modules
const tailwindPlugin = tailwindcss();
const origTransform = tailwindPlugin.transform;
if (origTransform) {
  tailwindPlugin.transform = function (code, id, options) {
    if (
      id &&
      (id.includes("?svelte&type=style") || id.includes("svelte&type=style"))
    ) {
      return;
    }
    return origTransform.call(this, code, id, options);
  };
}

// https://vite.dev/config/
export default defineConfig(async ({ mode }) => {
  const appVersion = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")).version;
  return {
  define: {
    __APP_FALLBACK_VERSION__: JSON.stringify(appVersion),
  },
  plugins: [
    tailwindPlugin,
    sveltekit(),
    ...(mode === "analyze"
      ? [
          visualizer({
            filename: "stats.html",
            template: "treemap",
            gzipSize: true,
            brotliSize: true,
          }),
        ]
      : []),
  ],

  // https://vitest.dev/config/
  test: {
    include: [
      "src/**/*.{test,spec}.{js,ts}",
      "tests/unit/**/*.{test,spec}.{js,ts}",
      "tests/feature/**/*.{test,spec}.{js,ts}",
    ],
    environment: "jsdom",
    setupFiles: ["src/shared/test/setup.ts"],
    resolve: {
      conditions: ["browser"],
    },
    server: {
      deps: {
        inline: [
          "svelte",
          "svelte/transition",
          "svelte/easing",
          "svelte/internal",
          "@sveltejs/kit",
          "@sveltejs/vite-plugin-svelte",
        ],
      },
    },
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "json-summary"],
      include: ["src/**/*.{ts,svelte}"],
      exclude: ["src/**/*.{test,spec}.ts", "src/**/*.graphql.ts", "src-tauri/**"],
      // Tiered coverage floors (line %):
      //   Tier 1 — offline core (sync engine + shared offline state): must not regress.
      //   Tier 2 — everything under src/shared: the offline-first backbone.
      //   Tier 3 — feature service layers and lib utils: logic units, no UI.
      //   Global floor: ratchet up as gaps are filled; never lower it.
      thresholds: {
        lines: 40,
        "src/shared/**": { lines: 90 },
        "src/shared/utils/**": { lines: 95 },
        "src/features/**/services/**": { lines: 80 },
        "src/lib/utils/**": { lines: 85 },
      },
    },
  },

  resolve: {
    conditions: ["browser"],
  },

  build: {
    // Runtime is Tauri WebView2 (evergreen Chromium) only — es2022 is safe
    // and enables top-level await for lazy locale loading.
    target: "es2022",
    rollupOptions: {
      output: {
        // Keep the GraphQL stack in one cacheable vendor chunk instead of
        // duplicating it across every lazy feature chunk.
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (
            id.includes("@apollo") ||
            id.includes("@wry") ||
            id.includes("/graphql/") ||
            id.includes("optimism") ||
            id.includes("zen-observable")
          ) {
            return "vendor-graphql";
          }
        },
      },
    },
  },

  // Vite options tailored for Tauri development and only applied in `tauri dev` or `tauri build`
  //
  // 1. prevent Vite from obscuring rust errors
  clearScreen: false,
  // 2. tauri expects a fixed port, fail if that port is not available
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      // 3. tell Vite to ignore watching `src-tauri`
      ignored: ["**/src-tauri/**"],
    },
  },
  };
});
