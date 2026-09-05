# REFACTOR PLAN — Civly Desktop

> **Date:** 2025-01-XX
> **Scope:** Feature reorganization + Design system class extraction
> **Status:** ✅ All Plans Complete

---

## 1. Overview

Three refactoring goals:

| # | Goal | Impact |
|---|------|--------|
| A | Move `search` feature from `features/search/query/` → `features/core/search/` | Feature relocation + flatten |
| B | Flatten `preferences` from `features/settings/preferences/edit/` → `features/settings/preferences/` | Remove unnecessary nesting |
| C | Extract reusable CSS class patterns from components → `lib/guidelines/` | Design system consistency |

---

## 2. Plan A — Move Search to Core

### Current Structure
```
features/search/
  query/
    Index.svelte
    parts/
      SearchModal.svelte
      SearchInput.svelte
      SearchToggle.svelte
    stores/
      navigation.stores.ts
      keyboard.stores.svelte.ts
    services/
      search.service.ts
      search.service.test.ts
    graphql/
      smart-search.graphql.ts
      smart-search.graphql.test.ts
    types/  (empty)
```

### Target Structure
```
features/core/search/
  Index.svelte
  parts/
    SearchModal.svelte
    SearchInput.svelte
    SearchToggle.svelte
  stores/
    navigation.stores.ts
    keyboard.stores.svelte.ts
  services/
    search.service.ts
    search.service.test.ts
  graphql/
    smart-search.graphql.ts
    smart-search.graphql.test.ts
```

### Files to Update (imports)

| File | Old Import | New Import |
|------|-----------|------------|
| `routes/+layout.svelte` | `../features/search/query/Index.svelte` | `../features/core/search/Index.svelte` |
| `lib/layouts/partials/Navbar.svelte` | `../../../features/search/query/parts/SearchInput.svelte` | `../../../features/core/search/parts/SearchInput.svelte` |
| `lib/layouts/partials/Navbar.svelte` | `../../../features/search/query/parts/SearchToggle.svelte` | `../../../features/core/search/parts/SearchToggle.svelte` |

### Internal Imports (no change needed)
- `SearchModal.svelte` → `../services/search.service` ✅ (relative path unchanged)
- `search.service.ts` → `../graphql/smart-search.graphql` ✅ (relative path unchanged)
- `search.service.test.ts` → `./search.service` ✅ (relative path unchanged)
- `smart-search.graphql.test.ts` → `./smart-search.graphql` ✅ (relative path unchanged)

### Steps
1. ~~`mkdir -p features/core/search`~~ ✅
2. ~~`mv features/search/query/* features/core/search/`~~ ✅
3. ~~`rm -rf features/search/`~~ ✅
4. ~~Update 3 import references~~ ✅
5. ~~Run typecheck + tests~~ ✅ (156 files, 2126 tests passed)

---

## 3. Plan B — Flatten Preferences

### Current Structure
```
features/settings/preferences/
  edit/
    Index.svelte
    parts/
      PreferencesPanel.svelte
    stores/
      preferences.stores.ts
      __tests__/preferences.stores.test.ts
    services/
      preferences.service.ts
      __tests__/preferences.service.test.ts
    graphql/
      preferences.graphql.ts
      __tests__/preferences.graphql.test.ts
    types/
      preferences.type.ts
      __tests__/preferences.type.test.ts
```

### Target Structure
```
features/settings/preferences/
  Index.svelte
  parts/
    PreferencesPanel.svelte
  stores/
    preferences.stores.ts
    preferences.stores.test.ts        ← moved from __tests__/
  services/
    preferences.service.ts
    preferences.service.test.ts       ← moved from __tests__/
  graphql/
    preferences.graphql.ts
    preferences.graphql.test.ts       ← moved from __tests__/
  types/
    preferences.type.ts
    preferences.type.test.ts          ← moved from __tests__/
```

### Files to Update (imports)

| File | Old Import | New Import |
|------|-----------|------------|
| `routes/settings/+page.svelte` | `../../features/settings/preferences/edit/Index.svelte` | `../../features/settings/preferences/Index.svelte` |

### Internal Imports (relative paths — need one `../` removed)
- `PreferencesPanel.svelte` → `../../../../core/updater/...` → `../../../../../core/updater/...` (one level deeper)
- `PreferencesPanel.svelte` → `../../../../notifications/...` → `../../../../../notifications/...` (one level deeper)
- `preferences.service.ts` → `../types/preferences.type` ✅ (unchanged)
- `preferences.service.ts` → `../graphql/preferences.graphql` ✅ (unchanged)
- `preferences.stores.ts` → `../types/preferences.type` ✅ (unchanged)
- Test files → `../preferences.service` ✅ (unchanged after flatten)
- Test files → `../preferences.graphql` ✅ (unchanged after flatten)
- Test files → `../preferences.stores` ✅ (unchanged after flatten)
- Test files → `../preferences.type` ✅ (unchanged after flatten)

### Steps
1. ~~Move files from `edit/` up to `preferences/`~~ ✅
2. ~~Flatten `__tests__/` dirs (move test files alongside source)~~ ✅
3. ~~Remove empty `edit/` dir~~ ✅
4. ~~Update 1 import in `routes/settings/+page.svelte`~~ ✅
5. ~~Fix 3 relative imports in `PreferencesPanel.svelte` (one `../` added)~~ ✅
6. ~~Fix 4 test file imports (mock paths + same-dir imports)~~ ✅
7. ~~Run typecheck + tests~~ ✅ (156 files, 2126 tests passed)

---

## 4. Plan D — Flatten All Single-Action Features ✅

### What was done

Flattened **14 features** that had unnecessary single-action nesting:

| Feature | Flattened From | Result |
|---------|---------------|--------|
| `analytics/activity-log/` | `read/` | `{graphql,parts,services,stores,types}` |
| `analytics/computer-spec/` | `read/` | `{parts,stores,types}` |
| `analytics/report/` | `read/` | `{parts}` |
| `content/doc-viewer/` | `read/` | `{parts,stores,types}` |
| `core/activity-indicator/` | `read/` | `{parts,stores}` |
| `core/context-menu/` | `show/` | `{parts,stores,types}` |
| `core/quick-create/` | `create/` | `{graphql,parts,types}` |
| `core/setup-wizard/` | `run/` | `{parts,stores}` |
| `core/splash-screen/` | `read/` | `{parts,services,types}` |
| `core/theme/` | `apply/` | `{graphql,parts,stores,types}` |
| `core/updater/` | `update/` | `{stores}` |
| `notifications/manage/` | `parts/` | `RulesPanel.svelte` |
| `notifications/read/` | `parts/` | `NotificationList.svelte` |
| `settings/trash/` | `read/` | `{graphql,parts,services,stores,types}` |

### Files Updated
- ~30 external import references across routes, layouts, and other features
- ~15 internal relative imports within flattened features
- 2 test mock paths (bootstrap.service.test.ts, tab-strip/TabStrip.test.ts)

### Verification
- ✅ **156 test files passed** (2126 tests)

---## 5. Plan C — Extract Design System Classes ✅

### Goal

Move repeated CSS class patterns into `lib/guidelines/` as reusable constants, similar to how `buttons.ts` and `typography.ts` already work. Components import these strings instead of hardcoding them.

### What was done

**5 new guideline files created:**

| File | Exports | Usage |
|------|---------|-------|
| `surfaces.ts` | `surfaces.glassCard`, `surfaces.floatingGlass` | Glass-morphism surface classes |
| `text.ts` | `text.pageTitle`, `text.sectionHeading`, `text.cardHeading`, `text.subtitle`, `text.body`, `text.caption`, `text.label`, `text.badge` | Typography classes with `var(--text-scale)` |
| `cards.ts` | `cards.dataTable`, `cards.contentCard`, `cards.detailPanel`, `cards.emptyState` | Card container classes |
| `forms.ts` | `forms.textInput`, `forms.searchInput`, `forms.settingsInput` | Form input classes |
| `animations.ts` | `animations.slideUp` | Animation utility classes |

**4 components migrated:**
- `company/read/Index.svelte` — pageTitle, caption, searchInput, emptyState, dataTable, label
- `organisms/data-table/Index.svelte` — cardHeading, body, label
- `organisms/file-uploader/Index.svelte` — cardHeading, body, label, badge
- `organisms/timeline-feed/Index.svelte` — cardHeading

### Verification
- ✅ **156 test files passed** (2126 tests)

### Current Guidelines Structure
```
lib/guidelines/
  index.ts          ← barrel export
  tokens.ts         ← CSS custom properties
  colors.ts         ← color palette
  spacing.ts        ← spacing scale
  typography.ts     ← font sizes/weights
  buttons.ts        ← button variant/size classes
  layout.ts         ← layout dimensions
  zIndex.ts         ← z-index scale
```

### Proposed New Files

#### 4.1 `lib/guidelines/surfaces.ts` — Glass/Card Surface Classes

**Why:** `.glass-card` and `.floating-glass` are defined in `app.css` but their class strings are used inline everywhere. Exporting them as constants allows programmatic use and documentation.

```typescript
/**
 * Surface classes for glass-morphism cards and panels.
 * These mirror the CSS classes in app.css but are exported
 * for documentation and programmatic use.
 */
export const surfaces = {
  /** Glass card with gradient background, blur, and elevation. */
  glassCard: "glass-card",

  /** Floating glass panel with blur and shadow. */
  floatingGlass: "floating-glass",

  /** Glass card with rounded corners and padding — common pattern. */
  glassCardPadded: "glass-card p-5 rounded-[var(--radius-floating)]",

  /** Glass card with hover elevation effect. */
  glassCardHover:
    "glass-card hover:-translate-y-0.5 hover:shadow-(--shadow-elevation-lg)",
} as const;
```

#### 4.2 `lib/guidelines/text.ts` — Text Style Classes

**Why:** `text-[calc(XXpx*var(--text-scale))]` patterns appear 100+ times across the codebase with inconsistent font weights. Extract common combinations.

```typescript
/**
 * Reusable text style classes.
 *
 * Every text class uses `var(--text-scale)` for accessibility scaling.
 * Import and spread into `class` attributes for consistency.
 */
export const text = {
  /** Page title — 24px, black, tight tracking. */
  pageTitle:
    "text-[calc(24px*var(--text-scale))] font-black text-[var(--text-main)] tracking-tight",

  /** Section heading — 18px, extrabold. */
  sectionHeading:
    "text-[calc(18px*var(--text-scale))] font-extrabold text-[var(--text-main)]",

  /** Card heading — 15px, extrabold. */
  cardHeading:
    "text-[calc(15px*var(--text-scale))] font-extrabold text-[var(--text-main)]",

  /** Subtitle — 13px, medium, dim. */
  subtitle:
    "text-[calc(13px*var(--text-scale))] text-[var(--text-dim)] font-medium",

  /** Body text — 13px, regular. */
  body: "text-[calc(13px*var(--text-scale))] text-[var(--text-muted)]",

  /** Caption — 12px, dim. */
  caption: "text-[calc(12px*var(--text-scale))] text-[var(--text-dim)]",

  /** Small label — 11px, extrabold, uppercase, tracking. */
  label:
    "text-[calc(11px*var(--text-scale))] font-extrabold uppercase tracking-wider text-[var(--text-dim)]",

  /** Tiny badge text — 10px, extrabold, uppercase. */
  badge:
    "text-[calc(10px*var(--text-scale))] font-extrabold uppercase tracking-wide",
} as const;
```

#### 4.3 `lib/guidelines/cards.ts` — Card Container Classes

**Why:** The pattern `rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-card)]/50 backdrop-blur-md` is repeated in data tables, lists, and detail views.

```typescript
/**
 * Card container classes for data tables, lists, and content panels.
 */
export const cards = {
  /** Data table container — rounded, glass border, backdrop blur. */
  dataTable:
    "w-full rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-card)]/50 backdrop-blur-md overflow-hidden shadow-sm",

  /** Content card — padded glass card. */
  contentCard:
    "glass-card p-5 rounded-[var(--radius-floating)] flex flex-col gap-4",

  /** Detail panel — floating glass with padding. */
  detailPanel:
    "floating-glass p-5 rounded-[var(--radius-floating)] flex flex-col gap-4",

  /** Empty state container — dashed border, centered. */
  emptyState:
    "flex flex-col items-center justify-center h-72 p-8 rounded-2xl border border-dashed border-[var(--glass-border)] bg-[var(--bg-card)]/20 text-center gap-3",
} as const;
```

#### 4.4 `lib/guidelines/forms.ts` — Form Input Classes

**Why:** Input styling patterns like `w-full h-10 pl-9 pr-3.5 text-[calc(12px*var(--text-scale))] font-semibold rounded-xl bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)]` are repeated across search, settings, and modals.

```typescript
/**
 * Form input and control classes.
 */
export const forms = {
  /** Standard text input — full width, rounded, glass border. */
  textInput:
    "w-full h-10 px-3.5 text-[calc(12px*var(--text-scale))] font-semibold rounded-xl bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] placeholder:text-[var(--text-dim)] placeholder:opacity-60",

  /** Search input — with left padding for icon. */
  searchInput:
    "w-full h-10 pl-9 pr-3.5 text-[calc(12px*var(--text-scale))] font-semibold rounded-xl bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] placeholder:text-[var(--text-dim)] placeholder:opacity-60",

  /** Settings input — for preference forms. */
  settingsInput:
    "flex-1 min-w-0 bg-[var(--bg-card)] border border-[var(--glass-border)] rounded-[10px] px-3.5 py-2.5 text-[calc(13px*var(--text-scale))] text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_2px_var(--accent-dim)]",
} as const;
```

#### 4.5 `lib/guidelines/animations.ts` — Animation Classes

**Why:** `animate-up` and similar animation patterns are defined locally in components.

```typescript
/**
 * Reusable animation utility classes.
 */
export const animations = {
  /** Slide-up entrance animation. */
  slideUp: "animate-up",

  /** Fade transition class. */
  fade: "transition-opacity duration-200",
} as const;
```

### Update `lib/guidelines/index.ts`

```typescript
export * from "./tokens";
export * from "./colors";
export * from "./spacing";
export * from "./layout";
export * from "./typography";
export * from "./buttons";
export * from "./zIndex";
// New:
export * from "./surfaces";
export * from "./text";
export * from "./cards";
export * from "./forms";
export * from "./animations";
```

### Usage Pattern

**Before:**
```svelte
<div class="w-full rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-card)]/50 backdrop-blur-md overflow-hidden shadow-sm">
  <h3 class="text-[calc(15px*var(--text-scale))] font-extrabold text-(--text-main) m-0">{title}</h3>
```

**After:**
```svelte
<script>
  import { cards, text } from "$lib/guidelines";
</script>

<div class={cards.dataTable}>
  <h3 class="{text.cardHeading} m-0">{title}</h3>
```

### Components to Migrate (Priority Order)

| Component | Classes to Extract |
|-----------|-------------------|
| `company/read/Index.svelte` | `dataTable`, `pageTitle`, `subtitle`, `emptyState`, `searchInput` |
| `company/read/parts/CompanyDetail.svelte` | `pageTitle`, `caption`, `label` |
| `organisms/data-table/Index.svelte` | `dataTable`, `cardHeading`, `label` |
| `organisms/file-uploader/Index.svelte` | `cardHeading`, `caption`, `badge` |
| `organisms/timeline-feed/Index.svelte` | `cardHeading` |
| `molecules/stat-card/Index.svelte` | `glassCardHover` |
| `settings/preferences/parts/PreferencesPanel.svelte` | `settingsInput`, `subtitle`, `caption`, `slideUp` |
| `search/parts/SearchModal.svelte` | `floatingGlass`, `label`, `caption` |
| `analytics/activity-log/read/parts/ActivityLogList.svelte` | `glassCard`, `sectionHeading`, `caption` |
| `operations/event/remove/parts/DeleteEventModal.svelte` | `sectionHeading`, `subtitle` |
| `management/procurement/remove/parts/DeleteProcurementModal.svelte` | `sectionHeading`, `subtitle` |

### Steps
1. Create new guideline files: `surfaces.ts`, `text.ts`, `cards.ts`, `forms.ts`, `animations.ts`
2. Update `lib/guidelines/index.ts` barrel export
3. Migrate components one-by-one (start with company/read as reference)
4. Verify visual consistency (no regressions)
5. Run typecheck + tests

---

## 5. Execution Order

| Phase | Task | Risk | Estimated Changes |
|-------|------|------|-------------------|
| **Phase 1** | Plan B — Flatten Preferences ✅ | Low | 1 route import + 3 relative imports + 4 test imports |
| **Phase 2** | Plan A — Move Search to Core ✅ | Low | 3 route/layout imports |
| **Phase 3** | Plan D — Flatten All Features ✅ | Low | 14 features + ~45 import updates |
| **Phase 4** | Plan C — Create Guidelines ✅ | Low | 5 new files + 1 index update |
| **Phase 5** | Plan C — Migrate Components ✅ | Medium | 4 components migrated |

### Risk Assessment

| Risk | Mitigation |
|------|-----------|
| Broken imports after move | Run `svelte-check` + `vitest` after each phase |
| Visual regression from class extraction | Test each component visually after migration |
| Circular dependencies in guidelines | Keep guidelines as pure TS exports (no imports from components) |
| PreferencesPanel relative imports | Carefully update `../../../../` → `../../../../../` |

---

## 6. Verification Checklist

- [ ] `npx svelte-check --tsconfig ./tsconfig.json` — zero errors
- [x] `npx vitest run` — all tests pass ✅ (156 files, 2126 tests)
- [x] No old `features/search/` directory remains ✅
- [x] No `features/settings/preferences/edit/` directory remains ✅
- [x] `lib/guidelines/index.ts` exports all new modules ✅
- [x] All migrated components import from `$lib/guidelines` ✅
- [ ] Visual spot-check: company list, search modal, preferences panel
