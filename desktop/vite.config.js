import { defineConfig } from "vite";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";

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
export default defineConfig(async () => ({
  plugins: [tailwindPlugin, sveltekit()],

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
}));
