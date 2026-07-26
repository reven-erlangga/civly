# Upload API Reference

# Tipe Data Fitur Unggah & Kompresi

## Objek

### ImageKitAuth
Payload parameter aman yang berisi token autentikasi unggahan.
```graphql
type ImageKitAuth {
  token: String!
  expire: Int!
  signature: String!
  publicKey: String!
}
```


# Query Fitur Unggah & Kompresi

## `uploadAuth`
Membuat token dan tanda tangan autentikasi ImageKit sementara untuk client-side upload.

### Permintaan (Request)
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

### Contoh Tanggapan (Response)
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


# Mutasi Fitur Unggah & Kompresi

## `compressPdf`
Menerima payload file PDF berformat Base64, mengoptimasi dan mengkompresi aliran stream internal, serta mengembalikan string PDF hasil kompresi dalam format Base64.

### Permintaan (Request)
```graphql
mutation CompressPdf($payload: String!) {
  compressPdf(pdfBase64: $payload)
}
```

### Variabel (Variables)
```json
{
  "payload": "JVBERi0xLjQKJVRleHQ..."
}
```


