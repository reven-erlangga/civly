# Search (Smart Quick Search)

Open global search by:

- Clicking the **Smart Quick Search** box in the top navigation bar, or
- Pressing **⌘ + K** (macOS) / **Ctrl + K**.

## How to Use

1. Type a keyword (1+ characters; server search activates from 2 characters).
2. Local results appear instantly: menu navigation, **companies**, **procurements**, **projects**, and attachments of procurements you have opened.
3. When **activated** and a server is configured, backend (smart search) results are appended below.
4. Navigate with **↑/↓**, select with **Enter**, or click a result. **Esc** closes the search.

## Result Types

| Category | Source | Action |
|---|---|---|
| Menu navigation | local | opens page |
| Companies | local SQLite | opens Companies page |
| Procurements | SQLite + backend | opens procurement detail |
| Projects | backend (GraphQL) | opens project detail |
| Files | local attachments you opened | opens file preview |
| Server results | backend (licensed) | opens target page |
