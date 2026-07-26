# Banner API Reference

# Banner Types

GraphQL types and inputs for the Banner feature.

## Banner
Represents a banner record.
- `id`: `UUID!`
- `title`: `String!`
- `content`: `String!` (HTML content)
- `isActive`: `Boolean!`
- `startAt`: `DateTime` (Nullable)
- `endAt`: `DateTime` (Nullable)
- `createdAt`: `DateTime`
- `updatedAt`: `DateTime`

## CreateBannerInput
- `title`: `String!`
- `content`: `String!`
- `startAt`: `DateTime` (Nullable)
- `endAt`: `DateTime` (Nullable)

## UpdateBannerInput
- `title`: `String` (Nullable)
- `content`: `String` (Nullable)
- `isActive`: `Boolean` (Nullable)
- `startAt`: `DateTime` (Nullable)
- `endAt`: `DateTime` (Nullable)


# Banner Queries

GraphQL queries for fetching banners.

## banners
Retrieves a list of banners, optionally filtered by `isActive` (when active, also respects the schedule start/end bounds).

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
Retrieves a single banner by UUID.

```graphql
query {
  banner(id: "BANNER_UUID") {
    id
    title
    content
    isActive
    startAt
    endAt
  }
}
```

## Banners Subscription (Streaming)
Receive a stream of banners every 5 seconds, optionally filtered by `isActive`.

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


# Banner Mutations

GraphQL mutations for writing, updating, and deleting banners.

## createBanner
Creates a new HTML banner, optionally with a start and end schedule.

```graphql
mutation {
  createBanner(input: {
    title: "Welcome to Civly"
    content: "<h1>Hello!</h1><p>We are glad to have you here.</p>"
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
Updates an existing banner.

```graphql
mutation {
  updateBanner(
    id: "BANNER_UUID",
    input: {
      title: "Updated Title"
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
Deletes a banner by UUID.

```graphql
mutation {
  deleteBanner(id: "BANNER_UUID")
}
```


