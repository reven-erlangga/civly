# Notifications & Rules Engine

The Notifications module provides customizable notification preferences, in-app notification center, desktop system notifications, and automated reminder rules.

## Key Capabilities

- **In-App Notification Center**: Collapsible right panel listing all unread and historical notifications.
- **Native Desktop Notifications**: Integrates with macOS and Windows notification systems via Tauri's notification plugin.
- **Configurable Notification Rules** (stored locally):
  - `Task Reminder`: trigger automated reminders before a task is due (configurable lead time).
  - `System Alerts`: sync, backup, and system events.
  - `General`: general app notifications.
- **Per-rule desktop toggle**: each rule can enable/disable native desktop notifications independently.

## Managing Notification Rules

1. Open **Pengaturan (Settings)** -> **Preferensi**.
2. Scroll to the **Notification Rules** section.
3. Configure lead times for upcoming tasks and toggle desired notification channels.
