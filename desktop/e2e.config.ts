import type { E2EConfig } from "e2e";
import { web } from "@e2e-dev/web";
import { opencodeConsole } from "e2e/oauth/opencode-console";

/**
 * Model resolution:
 * 1. OPENCODE_MODEL or E2E_MODEL env (e.g. "go/muse-spark-1.3-contributor", "muse-spark-1.3")
 * 2. Defaults to OpenCode Go: "go/muse-spark-1.3-contributor"
 */
const modelId =
    process.env.OPENCODE_MODEL ||
    process.env.E2E_MODEL ||
    "go/muse-spark-1.3-contributor";

const appUrl = process.env.E2E_BASE_URL || "http://localhost:1420";

export default {
    targets: [
        {
            engine: web(),
            app: {
                url: appUrl,
                command: {
                    executable: "pnpm",
                    args: ["dev", "--", "--host", "127.0.0.1"],
                },
            },
        },
    ],
    tests: ["tests/e2e-agent/**/*.e2e.ts"],
    video: (process.env.VIDEO as any) || (process.env.RECORD_VIDEO ? "on" : "off"),
    agents: {
        default: {
            model: opencodeConsole(modelId as any),
        },
    },
    timeout: 180_000,
    actionTimeout: 30_000,
} satisfies E2EConfig;
