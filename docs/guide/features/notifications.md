# Notifications & Rules Engine

The Notifications module provides customizable notification preferences, in-app notification center, desktop system notifications, and automated reminder rules.

## Key Capabilities

- **In-App Notification Center**: Collapsible right panel listing all unread and historical notifications.
- **Native Desktop Notifications**: Integrates with macOS and Windows notification systems via Tauri's notification plugin.
- **Configurable Notification Rules**:
  - `Task Reminder`: Trigger automated reminders before task/milestone deadlines (5 min, 15 min, 1 hour, 1 day, etc.).
  - `Sync Status`: Alerts on background synchronization errors or completions.
  - `License & Security`: Notices about license renewal or device verification events.
- **Sound & Quiet Hours**: Support for audible cues and silent operation periods.

## Managing Notification Rules

1. Open **Pengaturan (Settings)** -> **Preferensi**.
2. Scroll to the **Notification Rules** section.
3. Configure lead times for upcoming tasks and toggle desired notification channels.
