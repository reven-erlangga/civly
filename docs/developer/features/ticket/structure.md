# Ticket Folder Structure

The Ticket module follows a modular codebase pattern in the Rust backend (`src/features/ticket/`).

```
src/features/ticket/
├── mod.rs          # Declares submodule structure and exposes endpoints
├── types.rs        # Holds DTO structs, enums, HasAttachments trait, and models
├── service.rs      # Implements CRUD services, validation, and priority clustering
└── controller.rs   # Handles async-graphql query and mutation resolvers
```

### Module Descriptions
- **`mod.rs`**: Gateway exposing module components to the parent graph.
- **`types.rs`**: Declares structures that parse inputs and serialize DB rows.
- **`service.rs`**: Core domain logic including keyword scoring logic and sqlx executions.
- **`controller.rs`**: Exposes query/mutation resolvers that map client inputs to service layers.
