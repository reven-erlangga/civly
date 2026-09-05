//! System tray integration for Civly.
//!
//! - macOS: shows a status item in the menu bar with a dynamic icon and
//!   tooltip reflecting active background tasks.
//! - Windows/Linux: system tray icon in the notification area.
//!
//! The tray is rebuilt whenever the set of active tasks changes so the menu
//! always reflects the current state.

use tauri::{
    App, Emitter, Manager,
    menu::{MenuBuilder, MenuItemBuilder, PredefinedMenuItem},
    tray::{TrayIconBuilder, TrayIconEvent},
};

use crate::models::background_task::TaskSnapshot;

// ── Constants ────────────────────────────────────────────────────────────

const TRAY_ID: &str = "civly-tray";

// ── Public API ───────────────────────────────────────────────────────────

/// Build the system tray icon and register it with the app.
///
/// Called once during `setup`. After that, call `update_tray` whenever
/// the task list changes.
pub fn build_tray(app: &App) -> tauri::Result<()> {
    let snapshot = {
        let state = app.state::<crate::state::app_state::AppState>();
        state.task_manager.snapshot()
    };

    let menu = build_tray_menu(app.handle(), &snapshot)?;

    #[cfg(target_os = "macos")]
    let tray_icon = tauri::image::Image::from_bytes(include_bytes!("../icons/tray-icon.png"))
        .unwrap_or_else(|_| app.default_window_icon().unwrap().clone());

    #[cfg(not(target_os = "macos"))]
    let tray_icon = app.default_window_icon().unwrap().clone();

    let mut builder = TrayIconBuilder::with_id(TRAY_ID)
        .icon(tray_icon)
        .tooltip(&build_tooltip(&snapshot))
        .menu(&menu)
        .show_menu_on_left_click(false);

    #[cfg(target_os = "macos")]
    {
        builder = builder.icon_as_template(true);
    }

    let _tray = builder
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: tauri::tray::MouseButton::Left,
                button_state: tauri::tray::MouseButtonState::Up,
                ..
            } = event
            {
                let app = tray.app_handle();
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.unminimize();
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }
        })
        .on_menu_event(|app, event| match event.id.as_ref() {
            "tray-show-window" => {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.unminimize();
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }
            "tray-quit" => {
                app.exit(0);
            }
            id if id.starts_with("tray-task-") => {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.unminimize();
                    let _ = window.show();
                    let _ = window.set_focus();
                    let _ = app.emit("tray:task-clicked", &id["tray-task-".len()..]);
                }
            }
            _ => {}
        })
        .build(app)?;

    Ok(())
}

/// Rebuild the tray menu and tooltip to reflect the current task state.
pub fn update_tray(app: &tauri::AppHandle) {
    let snapshot = {
        let state = app.state::<crate::state::app_state::AppState>();
        state.task_manager.snapshot()
    };

    if let Some(tray) = app.tray_by_id(TRAY_ID) {
        let _ = tray.set_tooltip(Some(build_tooltip(&snapshot)));
        if let Ok(menu) = build_tray_menu(app, &snapshot) {
            let _ = tray.set_menu(Some(menu));
        }
    }
}

// ── Internal ─────────────────────────────────────────────────────────────

fn build_tooltip(snap: &TaskSnapshot) -> String {
    if snap.active_count == 0 {
        "Civly".to_string()
    } else if snap.active_count == 1 {
        let task = snap
            .tasks
            .iter()
            .find(|t| {
                matches!(
                    t.status,
                    crate::models::background_task::TaskStatus::Running
                        | crate::models::background_task::TaskStatus::Pending
                )
            })
            .unwrap();
        format!("Civly — {}: {}", task.kind, task.label)
    } else {
        format!("Civly — {} background tasks active", snap.active_count)
    }
}

fn build_tray_menu(
    app: &tauri::AppHandle,
    snap: &TaskSnapshot,
) -> tauri::Result<tauri::menu::Menu<tauri::Wry>> {
    let mut builder = MenuBuilder::new(app);

    // ── Active tasks section ──────────────────────────────────────────────
    let active_tasks: Vec<_> = snap
        .tasks
        .iter()
        .filter(|t| {
            matches!(
                t.status,
                crate::models::background_task::TaskStatus::Pending
                    | crate::models::background_task::TaskStatus::Running
            )
        })
        .collect();

    if !active_tasks.is_empty() {
        let header = MenuItemBuilder::with_id(
            "tray-header-active",
            format!("⏳ Active Tasks ({})", active_tasks.len()),
        )
        .enabled(false)
        .build(app)?;
        builder = builder.item(&header);

        for task in &active_tasks {
            let progress_str = task
                .progress
                .map(|p| format!(" ({:.0}%)", p * 100.0))
                .unwrap_or_default();
            let label = format!("{} {}{}", task.kind, task.label, progress_str);
            let item = MenuItemBuilder::with_id(format!("tray-task-{}", task.id), label)
                .build(app)?;
            builder = builder.item(&item);
        }

        builder = builder.item(&PredefinedMenuItem::separator(app)?);
    }

    // ── Recent history section ────────────────────────────────────────────
    let recent: Vec<_> = snap
        .tasks
        .iter()
        .filter(|t| {
            matches!(
                t.status,
                crate::models::background_task::TaskStatus::Completed
                    | crate::models::background_task::TaskStatus::Failed
            )
        })
        .take(5)
        .collect();

    if !recent.is_empty() {
        let header = MenuItemBuilder::with_id("tray-header-recent", "📋 Recent")
            .enabled(false)
            .build(app)?;
        builder = builder.item(&header);

        for task in &recent {
            let icon = match task.status {
                crate::models::background_task::TaskStatus::Completed => "✅",
                crate::models::background_task::TaskStatus::Failed => "❌",
                _ => "•",
            };
            let label = format!("{} {} {}", icon, task.kind, task.label);
            let item = MenuItemBuilder::with_id(format!("tray-task-{}", task.id), label)
                .enabled(false)
                .build(app)?;
            builder = builder.item(&item);
        }

        builder = builder.item(&PredefinedMenuItem::separator(app)?);
    }

    // ── Always-visible items ──────────────────────────────────────────────
    let show_window = MenuItemBuilder::with_id("tray-show-window", "Open Civly")
        .build(app)?;
    builder = builder.item(&show_window);

    builder = builder.item(&PredefinedMenuItem::separator(app)?);

    let quit = MenuItemBuilder::with_id("tray-quit", "Quit Civly").build(app)?;
    builder = builder.item(&quit);

    builder.build()
}
