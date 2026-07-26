# Banner API Reference

# Tipe Banner

Tipe GraphQL dan input untuk fitur Banner.

## Banner
Merepresentasikan data banner.
- `id`: `UUID!`
- `title`: `String!`
- `content`: `String!` (Konten dalam format HTML)
- `isActive`: `Boolean!`
- `startAt`: `DateTime` (Opsional)
- `endAt`: `DateTime` (Opsional)
- `createdAt`: `DateTime`
- `updatedAt`: `DateTime`

## CreateBannerInput
- `title`: `String!`
- `content`: `String!`
- `startAt`: `DateTime` (Opsional)
- `endAt`: `DateTime` (Opsional)

## UpdateBannerInput
- `title`: `String` (Opsional)
- `content`: `String` (Opsional)
- `isActive`: `Boolean` (Opsional)
- `startAt`: `DateTime` (Opsional)
- `endAt`: `DateTime` (Opsional)


# Query Banner

Query GraphQL untuk mengambil data banner.

## banners
Mengambil daftar semua banner, dapat difilter berdasarkan `isActive` (jika `true`, juga memperhatikan batas waktu `startAt` dan `endAt`).

```graphql
query {
  banners(isActive: true) {
    id
    title
    content
    isActive
    startAt
    endAt
    createdAt
  }
}
```

## banner
Mengambil satu banner berdasarkan UUID.

```graphql
query {
  banner(id: "UUID_BANNER") {
    id
    title
    content
    isActive
    startAt
    endAt
  }
}
```

## Subscription Banner (Streaming)
Menerima aliran data (stream) banner setiap 5 detik, dapat difilter berdasarkan `isActive`.

```graphql
subscription {
  bannersStream(isActive: true) {
    id
    title
    content
    isActive
    startAt
    endAt
    createdAt
  }
}
```


# Mutasi Banner

Mutasi GraphQL untuk menambah, mengedit, dan menghapus data banner.

## createBanner
Membuat banner HTML baru, dapat disertai dengan jadwal mulai (`startAt`) dan selesai (`endAt`).

```graphql
mutation {
  createBanner(input: {
    title: "Selamat Datang di Civly"
    content: "<h1>Halo!</h1><p>Senang melihat Anda di sini.</p>"
    startAt: "2026-06-14T00:00:00Z"
    endAt: "2026-06-20T23:59:59Z"
  }) {
    id
    title
    content
    isActive
    startAt
    endAt
  }
}
```

## updateBanner
Mengubah data banner yang ada.

```graphql
mutation {
  updateBanner(
    id: "UUID_BANNER",
    input: {
      title: "Judul Baru"
      isActive: false
      startAt: null
      endAt: "2026-06-30T00:00:00Z"
    }
  ) {
    id
    title
    isActive
    startAt
    endAt
  }
}
```

## deleteBanner
Menghapus banner berdasarkan UUID.

```graphql
mutation {
  deleteBanner(id: "UUID_BANNER")
}
```


