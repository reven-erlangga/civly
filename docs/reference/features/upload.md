# Upload API Reference

# Upload & Compression Feature Types

## Objects

### ImageKitAuth
Secure parameter payload containing authentication tokens.
```graphql
type ImageKitAuth {
  token: String!
  expire: Int!
  signature: String!
  publicKey: String!
}
```


# Upload & Compression Feature Queries

## `uploadAuth`
Generates temporary ImageKit secure signatures.

### Request
```graphql
query AuthDirectUpload {
  uploadAuth {
    token
    expire
    signature
    publicKey
  }
}
```

### Response Example
```json
{
  "data": {
    "uploadAuth": {
      "token": "49ff9142-b0cc-4081-bbfe-753ee9c0490b",
      "expire": 1781442000,
      "signature": "d049f5ea1259cb79e13d98781414bc91238eb1da",
      "publicKey": "your_public_key"
    }
  }
}
```


# Upload & Compression Feature Mutations

## `compressPdf`
Processes a Base64-encoded PDF payload, compresses internal streams, and returns the optimized Base64 representation.

### Request
```graphql
mutation CompressPdf($payload: String!) {
  compressPdf(pdfBase64: $payload)
}
```

### Variables
```json
{
  "payload": "JVBERi0xLjQKJVRleHQ..."
}
```


