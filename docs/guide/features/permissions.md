# Permissions & Onboarding

On first launch, Civly asks for the system permissions it needs:

- **Microphone** — for recording voice comments on documents.
- **Notifications** — for system alerts.

## Permission Flow

1. After the *Setup Wizard*, the **Permissions Required** dialog appears.
2. Choose **Allow** or **Deny** for each permission.
3. Decisions are saved and can be changed anytime in **Preferences → Security & Permissions**, or via **Reset Permissions**.

## macOS

- **Microphone**: the app ships `NSMicrophoneUsageDescription`, so macOS shows the system prompt when `getUserMedia` is called. If previously denied at the OS level, enable Civly under *System Settings → Privacy & Security → Microphone*, then press **Request Permission** again.
- **Notifications**: uses `tauri-plugin-notification`, which triggers the macOS prompt automatically.

## Displayed Status

- **Granted / Enabled** — permission given.
- **Not Granted / Disabled** — permission denied or undecided.

> [!IMPORTANT]
> In-app decisions do not always reflect OS settings. If the app says "Granted" but a feature does not work, check the OS privacy settings.
