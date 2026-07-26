# Todo API Reference

# Tipe Data Fitur Todo

## Objek

### Todo
Mempresentasikan item tugas individu.
```graphql
type Todo {
  id: String!
  title: String!
  completed: Boolean!
}
```

## Input

### CreateTodo
Digunakan untuk mengirim data pembuatan tugas ke mutasi.
```graphql
input CreateTodo {
  title: String!
}
```


# Query Fitur Todo

## `todos`
Mengambil daftar semua item todo, diurutkan berdasarkan abjad judul.

### Permintaan (Request)
```graphql
query GetTodos {
  todos {
    id
    title
    completed
  }
}
```

### Contoh Tanggapan (Response)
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


# Mutasi Fitur Todo

## `createTodo`
Membuat tugas baru. Mendukung idempotensi menggunakan header HTTP `Idempotency-Key`.

### Permintaan (Request)
```graphql
mutation NewTodo($input: CreateTodo!) {
  createTodo(todoData: $input) {
    id
    title
    completed
  }
}
```

### Variabel (Variables)
```json
{
  "input": {
    "title": "Configure Prometheus metrics"
  }
}
```

### Contoh Tanggapan (Response)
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
Menghapus tugas berdasarkan ID string.

### Permintaan (Request)
```graphql
mutation RemoveTodo($id: String!) {
  deleteTodo(id: $id)
}
```

### Variabel (Variables)
```json
{
  "id": "e963eeab-9378-4395-88fb-97594957e8be"
}
```

### Contoh Tanggapan (Response)
```json
{
  "data": {
    "deleteTodo": true
  }
}
```


