# Civly Design Guidelines

Design tokens and frontend conventions for the Civly desktop app. Centralizing
layout, button, spacing and color constants here keeps the UI easy to maintain
and consistent across every feature.

## Tokens

| File | Purpose |
|---|---|
| `tokens.ts` | **Single source of truth for CSS variables** (`var(--…)`) — dark + light themes. Regenerates `styles/tokens.css` via `pnpm tokens:sync` |
| `colors.ts` | Color palette (source of color values consumed by `tokens.ts`) |
| `spacing.ts` | 4px grid spacing scale |
| `layout.ts` | Navbar / right-panel / content padding / breakpoints |
| `typography.ts` | Font family, base sizes, weights |
| `buttons.ts` | Button variants & sizes (mirrors `atoms/Button.svelte`) |
| `zIndex.ts` | Stacking-order scale |
| `index.ts` | Barrel export — import everything from here |

## CSS Tokens (single source of truth)

All CSS custom properties live in `tokens.ts` (colors imported from
`colors.ts`). `pnpm tokens:sync` generates `src/lib/styles/tokens.css` from
it, and `src/lib/styles/app.css` imports that file.

- **Edit a token** → change it in `tokens.ts`, then run `pnpm tokens:sync`.
- The script also runs automatically via `predev` / `prebuild` (so `pnpm dev`,
  `pnpm build`, `pnpm tauri dev`, and `pnpm tauri build` always regenerate).
- `tokens.css` is generated — never edit it directly.
- Markup still uses `var(--accent)` / `bg-(--accent)` etc. so theming stays
  reactive; `tokens.ts` is only the source of their values.

## Usage

```ts
import { colors, spacing, layout, buttons, zIndex } from "$lib/guidelines";
```

> **Preference:** in Svelte markup use the CSS variables (`var(--accent)`) and
> the atom components (`Button`, `Card`, etc.) so theming stays reactive. These
> TS tokens are for documentation, inline styles, charts/canvas, and any context
> that must build classes programmatically.

## Atomic Design

Components live under `src/lib/components/`:

- **atoms** — smallest building blocks (`Button`, `Input`, `Badge`, `Modal`, …)
- **molecules** — groups of atoms (`ConfirmDialog`, `DatePicker`, `Toolbar`, …)
- **organisms** — composite sections (`DataTable`, `Navbar`, `Sidebar`, …)

### Rules
- Build new UI from existing atoms/molecules; don't hand-roll raw HTML where an
  atom already exists.
- Add a new atom/molecule under the correct folder with co-located tests in
  `__tests__/`.
- Never place page logic inside atoms; atoms stay presentational and reusable.

## Localization

All user-facing strings go through `t()` from `$lib/utils/i18n`:

```svelte
import { t } from "$lib/utils/i18n";
<p>{t('some.namespace.key')}</p>
```

- Keys are added to both `src/lib/locales/en.json` and `src/lib/locales/id.json`.
- Use dot-separated namespaced keys (`feature.thing`).
- Use `{{param}}` placeholders for interpolation: `t('x.count', { n })`.
- Do **not** hard-code UI text in components; always localize.

## Feature Slice Pattern

Each feature under `src/features/<domain>/<feature>/` is organized **by action**.
CRUD features use `shared/ read/ create/ edit/ remove/`; non-CRUD features use
`shared/` plus action folders that match their function (e.g. `query/`, `activate/`,
`backup/`, `restore/`, `run/`).

```
shared/   — used across actions: types, parts, schemas, cross-action services/stores
types/    — TypeScript interfaces
graphql/  — GraphQL queries & mutations for this action
parts/    — UI parts (previously `components/`) for this action
services/ — API / sync calls for this action
stores/   — state management for this action
schemas/  — Zod validation (form actions)
Index.svelte — this action's page/entry (previously under `pages/`)
```

- **No `pages/` or `components/` folders** inside features — every action is
declared by its own folder with an `Index.svelte` entry.
- The create/edit form modal shared by both actions lives once in
  `src/lib/components/molecules/<Feature>Modal.svelte`; `create/Index.svelte`
  and `edit/Index.svelte` mount it with `mode="create"/"edit"`.
- Form stores shared by create+edit live in `src/shared/stores/`.
- Example: `features/management/company/{shared,read,create,edit,remove}`.

