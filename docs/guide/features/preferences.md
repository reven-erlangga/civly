# Preferences

The Preferences page (`/settings`) controls how the app looks and behaves. Open it via the sidebar **Administration → Preferences**.

## Server Configuration

- **Server URL** — the Civly backend (GraphQL) address. Leave empty for offline mode (local-only data).
- **Save** stores the URL and triggers an immediate sync attempt.

## Personalization

- **Font Size** — Small / Medium / Large. Applies globally (including fixed-size text) by scaling the interface.
- **Page Layout** — Left / Center / Right / Full. Positions the content column on wide screens.
- **Language** — Bahasa Indonesia / English.

## Security & Permissions

- **PIN / File Lock** — protect files with a PIN; "Clear All Pins" removes all locks.
- **Notifications** — permission status, "Request Permission" and "Test Notification" buttons.
- **Microphone** — mic permission status (for voice comments) and a "Request Permission" button.

> [!IMPORTANT]
> On macOS, microphone access requires a usage description (`NSMicrophoneUsageDescription`), which is included in the build. If permission was denied at the OS level, use **Reset Permissions** and request again.

## Updates

The **Updates** section shows the client version and a check button. Updates can also be checked from the app menu (**File → Check for Updates…**).

## Advanced Resets

- **Reset Permissions** — clears notification/microphone permission decisions.
- **Reset Server** — removes the saved server URL and asks for reconfiguration.
