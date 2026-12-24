# Test layout

```
tests/
  e2e/            Deterministic Playwright specs (*.spec.ts) — the CI gate.
                  `pnpm test:e2e:spec` (alias: `pnpm test:e2e` runs both suites)
    helpers/      Playwright helpers (prepareApp, waitForShell, Tauri stub)
    <domain>/     backup/, company/, core/, dashboard/, procurement/,
                  settings/, sticky-note/, sync/, trash/, ...

  e2e-agent/      AI-agent exploratory specs (*.e2e.ts) — opt-in, NOT in CI.
                  Run with `pnpm test:e2e:agent` (needs `e2e login` for the
                  model provider, see e2e.config.ts in the desktop root).
    helpers/      agent-setup.ts (browser init + Tauri IPC stub for agent runs)
    <domain>/     same domain split as e2e/

  unit/  feature/ Vitest suites (run via `pnpm test`)
```

Rules:

- New deterministic coverage goes in `e2e/<domain>/*.spec.ts` and must pass in
  the normal `pnpm test:e2e:spec` run. Specs that talk to the real PHP
  backend (`php-backend.spec.ts`, `sweep-online.spec.ts`) live in the
  `php-integration` Playwright project (serial, `workers: 1`) — see
  `playwright.config.ts`.
- Agent specs (`agent.act` / `agent.assert`, natural language) must NOT be
  placed under `e2e/`; they belong in `e2e-agent/` so the deterministic
  Playwright run never picks them up. The agent runner discovers them via
  the `tests` glob in `desktop/e2e.config.ts`.
- Domain folders mirror `src/features/<domain>/` where practical.
