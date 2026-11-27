# Sticky Notes

Sticky Notes is a local canvas of free-form notes. Notes are scoped to the
**device fingerprint** sent with every request, so each device sees only its own
notes — no license key or account is involved.

## How it works

1. The desktop app sends the device fingerprint headers (`X-Machine-UUID`,
   `X-Motherboard-UUID`, `X-CPU-ID`, `X-System-UUID`, `X-Disk-Serial`,
   `X-MAC-Address`) with each sticky-note request.
2. The backend stores the fingerprint with the note and filters list, update, and
   delete by that fingerprint.
3. Locally, notes live in the desktop SQLite/preferences store first and sync
   when a server is configured.

## Features

- **Local-first**: notes can be created and edited with no server at all.
- **Per-device isolation**: another device with a different fingerprint never
  sees these notes.
- **Color customization**: notes accept custom hex colors or color references.
- **Limit control**: retrieval can cap the number of notes for faster rendering.
- **Delete all**: a single action clears every note for the current device.
