# Todo API Reference

# Todo Feature Types

## Objects

### Todo
Represents an individual task item.
```graphql
type Todo {
  id: String!
  title: String!
  completed: Boolean!
}
```

## Inputs

### CreateTodo
Used to pass creation data to mutations.
```graphql
input CreateTodo {
  title: String!
}
```


# Todo Feature Queries

## `todos`
Fetches a list of all todo items sorted alphabetically by title.

### Request
```graphql
query GetTodos {
  todos {
    id
    title
    completed
  }
}
```

### Response Example
```json
{
  "data": {
    "todos": [
      {
        "id": "b1b2c3d4-5678-90ab-cdef-1234567890ab",
        "title": "Clean office",
        "completed": false
      }
    ]
  }
}
```


# Todo Feature Mutations

## `createTodo`
Creates a new task. Supports client-side idempotency via the HTTP header `Idempotency-Key`.

### Request
```graphql
mutation NewTodo($input: CreateTodo!) {
  createTodo(todoData: $input) {
    id
    title
    completed
  }
}
```

### Variables
```json
{
  "input": {
    "title": "Configure Prometheus metrics"
  }
}
```

### Response Example
```json
{
  "data": {
    "createTodo": {
      "id": "e963eeab-9378-4395-88fb-97594957e8be",
      "title": "Configure Prometheus metrics",
      "completed": false
    }
  }
}
```

---

## `deleteTodo`
Deletes an existing task by its string ID.

### Request
```graphql
mutation RemoveTodo($id: String!) {
  deleteTodo(id: $id)
}
```

### Variables
```json
{
  "id": "e963eeab-9378-4395-88fb-97594957e8be"
}
```

### Response Example
```json
{
  "data": {
    "deleteTodo": true
  }
}
```


