# Documents & File Viewer

The **Documents** area (`/files`) is the local document workspace. It works fully offline and is the place to browse, upload, and preview files outside a procurement.

## Folder tree

Documents are grouped into folders. Selecting **All** lists every document; selecting a folder filters the list. Folder metadata and documents are stored locally first.

## Upload

- Use the upload button or drag files onto the drop zone.
- Offline: the file is saved locally together with its metadata.
- Online: the file is uploaded through `POST /api/upload` and the returned URL is stored with the metadata.

See [Upload & Compression](/guide/features/upload) for the backend rules.

## Preview

Opening a document renders it in the full-bleed **Doc Viewer** tab:

| Type | Renderer |
|---|---|
| PDF | `PdfPage` |
| Image | `ImagePage` |
| Excel | `ExcelPage` |
| Plain text | `TxtPage` |

## Comments & highlights

The viewer exposes a comments sidebar and text highlights (yellow/green). Highlights are stored per document/file in the `highlight` store and persist through `localStorage`.

## Locked files

Files can be locked. A locked file must be unlocked for the session before its plaintext can be read; see [File Lock & Encryption](/guide/features/file_lock).

## Removal

Deleted documents go to [Trash](/guide/features/trash) first and can be restored from there.
