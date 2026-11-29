# Backup & Restore

Two ways to keep data safe: a single archive on this computer, and — if you use a server — snapshots stored there.

## Before you start
- Local backup: nothing to prepare. It is written to your **Downloads** folder and works without a server.
- Server snapshots: set the server address in **Preferences → Server Configuration**.
- Local backup (`.7z`) is only available in the Civly desktop app, not in a browser.

## Steps
1. Open **Administration → Backup & Restore** in the sidebar (the same card sits in **Preferences**).
2. Under **Local Backup (.7z)** press **Back Up Now**. Tick **Include server snapshot** first if you want a copy of the server data in the archive.
3. To roll back, press **Restore from File**, pick the archive, tick the acknowledgement, press **Restore Now**, then **Restart Application**.
4. For server snapshots, press **Create New Snapshot** in the **Server Snapshots** section, or use **Restore** / the bin icon in the table.

## Result
A new archive appears in **Backup History** (and in Downloads). A restore replaces local data on restart and keeps a safety backup of the previous data.

## Notes
- Restoring from an archive only replaces local data; the server keeps its own copy.
- **Total Snapshots**, **Storage Used**, and **Auto-Backup** summarise the server side.
- Restore asks you to confirm that current data will be replaced — read it before continuing.

## Troubleshooting
- The buttons are disabled with "only available in the desktop app" → open the Civly desktop app instead of the browser.
- **Create New Snapshot** is disabled → no server address is saved yet.
- Backup fails → check free disk space and that the Downloads folder is writable.
- A restore seems to do nothing → the app has to restart to finish; use **Restart Application**.

> Technical details: [Backup & Restore](/developer/features/backup)
