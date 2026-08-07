# Civly Design Guidelines

Design tokens and frontend conventions for the Civly desktop app. Centralizing
layout, button, spacing and color constants here keeps the UI easy to maintain
and consistent across every feature.

## Tokens

| File | Purpose |
|---|---|
| `colors.ts` | Color palette (mirrors CSS variables in `styles/app.css`) |
| `spacing.ts` | 4px grid spacing scale |
| `layout.ts` | Navbar / right-panel / content padding / breakpoints |
| `typography.ts` | Font family, base sizes, weights |
| `buttons.ts` | Button variants & sizes (mirrors `atoms/Button.svelte`) |
| `zIndex.ts` | Stacking-order scale |
| `index.ts` | Barrel export — import everything from here |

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

Each feature under `src/features/<domain>/<feature>/` follows:

```
types/    — TypeScript interfaces
graphql/  — GraphQL queries & mutations
services/ — API / sync calls
stores/   — state management
schemas/  — Zod validation
components/*.svelte — UI components
pages/*.svelte      — page/modal views
Index.svelte        — feature entry
```
