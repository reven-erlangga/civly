# Civly — Improve & Subscription Rationalization Plan

> **Status:** Draft for review
> **Scope:** Asset Management monorepo (`app/` backend, `desktop/` frontend)

---

## 1. Goal

Rationalize the app so that:

- **AI Chatbot is removed entirely** (backend + desktop + shared wiring).
- **Calendar (Event) is opened up** to all users (no lock gate).
- **The only subscription benefit is online sync**. Everything else is identical
  between Basic and Subscription tiers.
- The codebase follows **atomic design** and **localization** conventions
  consistently.
- A new **`desktop/src/lib/guidelines/`** design-token folder makes layout/button
  constants easy to maintain.

---

## 2. Files to Change

### 2.1 Backend (`app/`) — Remove AI Chatbot

| File | Change |
|---|---|
| `app/src/features/chatbot/` | **Delete** whole folder |
| `app/src/features/mod.rs` | Remove `pub mod chatbot;` |
| `app/src/graphql.rs` | Remove `ChatbotQuery`, `ChatbotMutation` imports + merged object members |
| `app/src/main.rs` | Remove chatbot route mount |
| `app/src/features/document/service.rs` | Remove chatbot references |
| `app/src/features/backup/mod.rs` | Remove chatbot references |

### 2.2 Desktop (`desktop/`) — Remove AI Chatbot

| File | Change |
|---|---|
| `desktop/src/features/ai/` | **Delete** whole folder |
| `desktop/src/lib/layouts/partials/Navbar.svelte` | Remove AI Assistant nav item + handler |
| `desktop/src/lib/layouts/partials/RightPanel.svelte` | Remove AI panel branch |
| `desktop/src/lib/layouts/WorkspaceArea.svelte` | Remove AI panel condition |
| `desktop/src/features/search/pages/SearchModal.svelte` | Remove AI Assistant search category + handler |
| `desktop/src/lib/stores/ui/ui.svelte.ts` | Remove AI state/methods |
| `desktop/src/lib/stores/ui.test.ts` | Remove AI tests/state |
| `desktop/src/lib/locales/en.json` | Remove `aiAssistant` keys |
| `desktop/src/lib/locales/id.json` | Remove `aiAssistant` keys |

### 2.3 Desktop — Open Calendar (Event)

| File | Change |
|---|---|
| `desktop/src/features/operations/event/pages/EventCalendarPage.svelte` | Remove `LockOverlay` import + `{#if !uiState.isActivated}` gate |

### 2.4 Subscription = Online Sync Only

- No feature-level lock remains after the above (chatbot gone, calendar open).
- Verify **no other** `LockOverlay` / license gate lingers in `desktop/src/features`.
- Confirm backend service-layer premium guards (Event, Backup) are either removed
  or not blocking (Event currently only has `TokenGuard`, which is fine).

### 2.5 New Design Tokens Folder

| File | Purpose |
|---|---|
| `desktop/src/lib/guidelines/colors.ts` | Color palette constants |
| `desktop/src/lib/guidelines/spacing.ts` | Spacing scale |
| `desktop/src/lib/guidelines/layout.ts` | Layout metrics (sidebar widths, max widths, etc.) |
| `desktop/src/lib/guidelines/typography.ts` | Font sizes / weights |
| `desktop/src/lib/guidelines/buttons.ts` | Button sizes / variants / paddings |
| `desktop/src/lib/guidelines/zIndex.ts` | Z-index scale |
| `desktop/src/lib/guidelines/index.ts` | Barrel export |
| `desktop/src/lib/guidelines/README.md` | Docs: atomic design + localization + how to use tokens |

### 2.6 Verification

- `cargo test` / `cargo build` in `app/`.
- `pnpm test` + typecheck in `desktop/`.

---

## 3. Flow

```mermaid
flowchart TD
    A[User Action] --> B{isActivated?}
    B -->|No| C[Local only]
    B -->|Yes| D[Online sync enabled]
    D --> E{Feature}
    E -->|Calendar/Event| F[Unlocked for all]
    E -->|Everything else| G[Same for all tiers]
```

---

## 4. Risks

- **UI wiring removal** touches shared layouts (`Navbar`, `RightPanel`,
  `WorkspaceArea`). Must be done carefully to avoid regressions.
- **Backend GraphQL schema merge** must not leave dangling chatbot references.
- **Tests** that reference chatbot/AI state must be updated in the same change set.
- Deleting folders (`chatbot/`, `ai/`) must confirm no other imports remain.

---

## 5. Confirmations Needed

1. Calendar "di open" = **remove the Event lock** so it is free for everyone. ✔
2. The **only** subscription benefit is **online sync**; all features otherwise
   identical. ✔
3. Proceed with deleting `app/src/features/chatbot/` and `desktop/src/features/ai/`.

---

*Awaiting your confirmation before any code changes.*

---

## 6. Careful Implementation & Total Coverage

The user requires **no failures at all**. The following safeguards are mandatory:

### 6.1 Careful, Minimal Edits
- **Never rewrite files from scratch.** Edit minimally and surgically.
- Use multi-edit batches per file so related changes stay consistent.
- **Do not break layout/UI** beyond what is requested.
- Re-check imports/exports after every deletion (chatbot, AI, lock gates).

### 6.2 Total Coverage
- After deleting chatbot/AI, run a repo-wide grep for leftover references:
  `chatbot`, `Chatbot`, `ai/assistant`, `showAiAssistant`, `openAiAssistant`,
  `toggleAiAssistant`, `aiAssistant`, `aiFocusProjectId`, `aiSearchQuery`.
- Confirm **zero** matches remain in active code (`app/src`, `desktop/src`,
  `desktop/src-tauri`). `app/scratch/`, `app/vendor/`, `bootstrap/` are legacy and
  not part of the active build.
- Verify **no leftover `LockOverlay`** gate blocks Calendar/Event.
- Verify the subscription benefit is reduced to **online sync only** in:
  - `desktop/src/lib/stores/ui/ui.svelte.ts` (gating state)
  - any service layer license checks
  - `LockOverlay` usages
- Ensure the `guidelines/` tokens are exported via `index.ts` and actually used
  where feasible (no dead exports).

### 6.4 Dead / Unused Code Removal
- Remove any dead code left behind by the chatbot/AI removal (orphan types,
  services, stores, graphql queries, unused imports, unused i18n keys).
- Remove unused feature folders/components that no longer have an entry point.
- Remove now-unused state/methods in `ui.svelte.ts` (e.g. AI state, any lock
  helpers that are no longer referenced).
- Sweep for unused imports and unreferenced exports touched by these changes
  (TS/`noUnusedLocals`, Rust `cargo clippy` warnings).
- Do **not** delete legacy `app/scratch/`, `app/vendor/`, `bootstrap/` — they are
  documented as non-active.

### 6.5 Docs Update
- Update `AGENTS.md` feature table (remove **Chatbot** row; correct the License
  Gating table so only online sync differs between tiers; note Calendar/Event is
  open).
- Update `CLAUDE.md` tech-stack overview (remove MongoDB/knowledge-base chatbot
  references if no longer used; reflect AI removal and Calendar unlock).
- Update `docs/` VitePress site (guide/reference/developer) wherever chatbot or
  Event-lock is described.
- Update `app/planning.md` (remove/deprecate chatbot phases; reflect new gating).
- Update `desktop/features/*.md` feature docs that reference AI Chatbot or locked
  Event/Calendar.
- Add `desktop/src/lib/guidelines/README.md` as part of the new design-token
  folder.
- Keep docs consistent with the new "sync is the only subscription benefit"
  story.

### 6.6 Full Test Pass
Run and require **green**:
- Backend: `cargo build` and `cargo test` in `app/`.
- Desktop: `pnpm test` (Vitest) and `pnpm check` (svelte-check / typecheck) in
  `desktop/`.
- Tauri: `cargo test` in `desktop/src-tauri/`.
- Fix any failing test caused by the changes; never leave a test broken.
- Update tests that reference chatbot/AI/Event-lock state in the **same** change
  set so coverage stays complete.

### 6.7 Sign-off
- Report the exact commands run and their results.
- Do not mark the task complete until every suite above is green and grep shows
  no dangling references.

*Awaiting your confirmation before any code changes.*
