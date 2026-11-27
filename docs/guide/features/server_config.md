# Server Configuration

Civly can run **offline** (data stored locally on the device) or **connected** to a Civly backend for cross-device sync.

## Saving the Server URL

1. Open **Preferences → Server Configuration**.
2. Enter the backend URL, e.g. `http://127.0.0.1:8080` or `https://api.civly.id`.
3. Click **Save** — the app immediately tries to process the sync queue.

You can also set the URL during the first-run **Setup Wizard** (step 4).

## Offline Mode

Leave the server URL empty for offline mode:

- All data (companies, procurements, events, documents, notes) is stored in **local SQLite**.
- The sync queue waits until the app is online again.
- Online sync stays unavailable until a server is set; every local feature (including backup) still works.

## Resetting the Server

In **Preferences → Advanced Resets**, the **Reset Server** button removes the saved URL and asks for reconfiguration.

> [!NOTE]
> The server URL is optional. Users without a server can still use all basic features locally.
