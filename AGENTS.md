# Civly — Agent Rules

## 🚨 Golden Rules (DO NOT BREAK)

1. **DO NOT change UI/layout without being asked.** Only do what is explicitly requested. When in doubt, ask first.
2. **DO NOT work on features that weren't requested.** YAGNI. Stay focused on the given task.
3. **DO NOT rewrite files from scratch.** Edit minimally. Never rewrite a file that already exists.

## Implementation Plan

### Required before:
- Adding new features
- Architecture changes
- Database / sync flow changes
- API changes (backend or frontend)

### Plan must include:
- Goal
- Files to change
- Flow (mermaid if needed)
- Risks
- User confirmation before coding starts

## Communication

### When in doubt, ASK!
- Not sure about a requirement? Ask.
- Want to change existing code? Ask first.
- Multiple options available? Ask which one to pick.

### Response format
- Short, concise, clear
- Bullet points, not long paragraphs
- Code in backticks
- File paths in backticks

## Coding Guidelines

### Backend (Rust)
- License/guard check ONLY in service layer for premium features (AI, Event, Backup)
- **DO NOT** add `TokenGuard` / `AdminUser` guard to Company, Project, or basic feature queries/mutations
- Enums MUST have `#[graphql(name = "PascalCase")]`
- REST endpoint `/api/upload` — NO auth guard
- CORS: `.attach(cors::CORS)` + `cors_preflight` route + `pub mod cors;`

### Frontend (Svelte 5)
- Create/update via `Modal` + `WizardStep`, NOT a separate page
- All CRUD is offline-first: save locally first, sync via `syncMutation`/`enqueueAndSync`
- Zod validation in `schemas/*.schema.ts`
- GraphQL queries in `graphql/*.graphql.ts`
- Service layer in `services/*.service.ts`
- Store in `stores/*.store.ts`
- Follow the Company feature pattern

### Upload File
- UNLICENSED: save locally only
- LICENSED: upload via REST `/api/upload` + save metadata
- Delete via GraphQL `deleteProcurementDocument` mutation

## Read These Files First
- `civly/CLAUDE.md` — project knowledge
- `civly/AGENTS.md` — rules (this file)
- `app/src/graphql.rs` — registered queries/mutations
- `app/src/main.rs` — mount & attach
- `desktop/src/features/company/` — correct implementation reference
