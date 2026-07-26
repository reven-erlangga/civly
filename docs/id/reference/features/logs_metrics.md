# Logs Metrics API Reference

# Tipe Data Fitur Log & Metrik

## Objek

### SystemMetrics
```graphql
type SystemMetrics {
  memoryMb: Float!
}
```


# Query Fitur Log & Metrik

## `logs`
Mengambil daftar hingga 20 tindakan audit terbaru yang dicatat di Redis.

### Permintaan (Request)
```graphql
query ViewAuditLogs {
  logs
}
```

---

## `metrics`
Mengambil ukuran RAM resident saat ini dari kontainer backend.

### Permintaan (Request)
```graphql
query ViewSystemMetrics {
  metrics {
    memoryMb
  }
}
```


# Mutasi Fitur Log & Metrik

Tidak ada mutasi langsung yang didefinisikan untuk log audit atau metrik sistem. Log audit secara otomatis diisi oleh mutasi fitur lainnya (misalnya `createTodo`, `createCompany`).


