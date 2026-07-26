# Project Structure

```text
src/
├── app/
│   ├── routes/          # Route definitions
│   └── providers/       # Global providers (Apollo, Zustand, Theme, etc.)
│
├── features/
│   ├── devices/
│   │   ├── components/  # Feature-specific UI components
│   │   ├── pages/       # Feature pages/screens
│   │   ├── stores/      # State management stores
│   │   ├── graphql/     # Queries, mutations, subscriptions
│   │   ├── services/    # Business logic & repositories
│   │   ├── types/       # Feature types/interfaces
│   │   └── Index.svelte # Feature entry point
│   │
│   └── monitoring/
│       ├── components/
│       ├── pages/
│       ├── stores/
│       ├── graphql/
│       ├── services/
│       ├── types/
│       └── Index.svelte # Feature entry point
│
├── shared/
│   ├── components/      # Reusable components
│   ├── graphql/         # Shared GraphQL client/config
│   ├── utils/           # Helpers & utilities
│   └── types/           # Shared types
│
└── tauri/
    ├── commands/        # Tauri invoke wrappers
    ├── events/          # Tauri event listeners/emitters
    └── services/        # Native OS integrations
```

# Rules

- Organize code by feature.
- Components are UI only.
- No GraphQL calls inside components.
- Access GraphQL through stores or services.
- Keep queries, mutations, and subscriptions inside each feature.
- Use Apollo Client for server state.
- Use stores for UI state.
- Use GraphQL Subscription for realtime updates.
- Use Tauri commands only for native OS access.
- Do not call `invoke()` directly from components.
- Put business logic in services/repositories.
- Put reusable code in `shared/`.
- Use file naming format:
- Store: `banner.store.ts`
- Service: `services/banner-repository.service.ts`
- GraphQL: `graphql/get-active-banners.graphql.ts`
- Type: `types/banner.type.ts`
- Shared Apollo client: `shared/graphql/apollo-client.graphql.ts`
