//! Native desktop notification delivery.
//!
//! The bundled `tauri-plugin-notification` delegates to `notify_rust`, which on
//! macOS uses the legacy `NSUserNotificationCenter`. That path never requests
//! notification permission and, crucially, does not implement
//! `shouldPresentNotification:`, so notifications are silently hidden while the
//! app is in the foreground (the most common reason "nothing shows up").
//!
//! To work around this we deliver macOS notifications through `osascript`'s
//! `display notification`, which reliably shows a banner (including while the
//! app is active) and does not require a permission grant. Other platforms
//! return `false` so the frontend falls back to the Tauri plugin.

/// Attempts to deliver a native desktop notification. Returns `true` only when
/// the notification was actually handed to the OS.
#[tauri::command]
pub fn notify_desktop(title: String, body: String) -> bool {
    #[cfg(target_os = "macos")]
    {
        notify_macos(&title, &body)
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = (title, body);
        false
    }
}

#[cfg(target_os = "macos")]
fn notify_macos(title: &str, body: &str) -> bool {
    let script = format!(
        "display notification {} with title {} sound name \"default\"",
        apple_quote(body),
        apple_quote(title)
    );

    std::process::Command::new("osascript")
        .arg("-e")
        .arg(script)
        .output()
        .map(|out| out.status.success())
        .unwrap_or(false)
}

/// Quotes a string as an AppleScript string literal.
#[cfg(target_os = "macos")]
fn apple_quote(s: &str) -> String {
    format!("\"{}\"", s.replace('\\', "\\\\").replace('"', "\\\""))
}
