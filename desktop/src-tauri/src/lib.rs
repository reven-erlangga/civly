mod commands;
mod error;
mod models;
mod repositories;
mod services;
mod state;
mod tray;

use state::app_state::AppState;
use tauri::{Emitter, Manager};

/// Native menu bar (macOS File/Edit/View/Window/Help, and Windows/Linux equivalents).
/// Menu clicks are forwarded to the webview via events (`menu:*`) so the Svelte
/// frontend handles the actual actions (e.g. "Check for Updates…").
#[cfg(desktop)]
fn build_app_menu(app: &tauri::App) -> tauri::Result<()> {
    use tauri::menu::{
        MenuBuilder, MenuItemBuilder, PredefinedMenuItem, SubmenuBuilder,
    };

    let check_updates = MenuItemBuilder::with_id("check-updates", "Check for Updates…").build(app)?;
    let toggle_sidebar = MenuItemBuilder::with_id("toggle-sidebar", "Toggle Sidebar").build(app)?;
    let reload = MenuItemBuilder::with_id("reload", "Reload").build(app)?;

    let file_menu = SubmenuBuilder::new(app, "File")
        .item(&check_updates)
        .separator()
        .item(&PredefinedMenuItem::close_window(app, None)?)
        .build()?;
    let edit_menu = SubmenuBuilder::new(app, "Edit")
        .item(&PredefinedMenuItem::undo(app, None)?)
        .item(&PredefinedMenuItem::redo(app, None)?)
        .separator()
        .item(&PredefinedMenuItem::cut(app, None)?)
        .item(&PredefinedMenuItem::copy(app, None)?)
        .item(&PredefinedMenuItem::paste(app, None)?)
        .item(&PredefinedMenuItem::select_all(app, None)?)
        .build()?;
    let view_menu = SubmenuBuilder::new(app, "View")
        .item(&reload)
        .item(&toggle_sidebar)
        .build()?;
    let window_menu = SubmenuBuilder::new(app, "Window")
        .item(&PredefinedMenuItem::minimize(app, None)?)
        .item(&PredefinedMenuItem::maximize(app, None)?)
        .item(&PredefinedMenuItem::close_window(app, None)?)
        .build()?;
    let help_menu = SubmenuBuilder::new(app, "Help")
        .item(&check_updates)
        .build()?;

    let menu = MenuBuilder::new(app)
        .items(&[&file_menu, &edit_menu, &view_menu, &window_menu, &help_menu])
        .build()?;
    app.set_menu(menu)?;

    app.on_menu_event(|app, event| match event.id().as_ref() {
        "check-updates" => {
            let _ = app.emit("menu:check-updates", ());
        }
        "toggle-sidebar" => {
            let _ = app.emit("menu:toggle-sidebar", ());
        }
        "reload" => {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.eval("window.location.reload()");
            }
        }
        _ => {}
    });

    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _argv, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.set_focus();
            }
        }))
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(|app| {
            let app_dir = app
                .path()
                .app_data_dir()
                .expect("failed to get app data dir");
            std::fs::create_dir_all(&app_dir).ok();
            let db_path = app_dir.join("civly.db").to_string_lossy().to_string();
            app.manage(AppState::new(&db_path));
            // PRD Offline: crash-safe — reset `processing` items back to `pending`
            let hardware_profile = {
                let state = app.state::<AppState>();
                let _ = state.db.requeue_processing_on_startup();
                // FR-2: ensure local attachments dir exists
                let _ = std::fs::create_dir_all(app_dir.join("attachments"));
                // Resolve effective performance tier + dynamic GPU flags before
                // the WebView environment exists (browser args are immutable
                // once the WebView is created).
                state.refresh_hardware_profile()
            };

            // Pre-warm the fingerprint only (used by device headers on the
            // first sync). Computer details are deferred until the user opens
            // the "My Computer" panel: on Windows the probe shells out to
            // PowerShell and costs ~1-2 s, which must not compete with startup.
            // The fingerprint is persisted, so later launches do no probe.
            {
                let state = app.state::<AppState>();
                let db = state.db.clone();
                let svc = state.system_info.clone();
                std::thread::spawn(move || {
                    let cached = db.get_preference("device_fingerprint").ok().flatten();
                    if cached.as_deref().unwrap_or("").is_empty() {
                        let fp = svc.get_device_fingerprint().to_string();
                        let _ = db.set_preference("device_fingerprint", &fp);
                    }
                });
            }

            eprintln!(
                "[Civly] hardware tier={} (detected={}) cores={} ram_gb={:?} gpu_flags={}",
                hardware_profile.tier,
                hardware_profile.detected_tier,
                hardware_profile.cores,
                hardware_profile.ram_gb,
                hardware_profile.gpu_flags_enabled
            );

            #[cfg(any(windows, target_os = "linux"))]
            {
                use tauri_plugin_deep_link::DeepLinkExt;
                let _ = app.deep_link().register_all();
            }

            // Main window is declared with `create: false` in tauri.conf.json so
            // we can pass hardware-dependent WebView2 arguments at runtime.
            let window_config = app
                .config()
                .app
                .windows
                .iter()
                .find(|w| w.label == "main")
                .cloned()
                .ok_or_else(|| "missing main window config".to_string())?;
            let init_script =
                services::system_info::profile::initialization_script(&hardware_profile);
            let browser_args = services::system_info::profile::browser_args_for(
                &hardware_profile.tier,
                hardware_profile.gpu_flags_enabled,
            );
            #[allow(unused_mut)]
            let mut builder = tauri::WebviewWindowBuilder::from_config(app.handle(), &window_config)?
                .visible(false)
                .initialization_script(init_script);
            #[cfg(target_os = "windows")]
            {
                builder = builder.additional_browser_args(&browser_args);
            }
            #[cfg(not(target_os = "windows"))]
            {
                let _ = browser_args;
            }
            let main_window = builder.build()?;
            let _ = main_window.show();

            #[cfg(desktop)]
            build_app_menu(app)?;
            #[cfg(desktop)]
            tray::build_tray(app)?;

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::system::get_hardware_profile,
            commands::system::get_computer_summary,
            commands::system::get_computer_details,
            commands::system::get_device_fingerprint,
            commands::system::queue_offline_data,
            commands::system::flush_sync_queue,
            commands::system::save_file_to_downloads,
            commands::system::save_attachment_local,
            commands::system::read_attachment_local,
            commands::system::print_document_native,
            commands::notify::notify_desktop,
            commands::company::pop_sync_queue,
            commands::company::create_company,
            commands::company::list_companies,
            commands::company::list_companies_page,
            commands::company::get_company,
            commands::company::update_company,
            commands::company::delete_company,
            commands::company::mark_company_stored,
            commands::company::save_company_sync,
            commands::company::save_companies_sync,
            commands::preference::set_preference,
            commands::preference::get_preference,
            commands::preference::get_all_preferences,
            commands::preference::get_preferences_by_prefix,
            commands::local_search::local_content_search,
            commands::procurement::create_procurement,
            commands::procurement::list_procurements,
            commands::procurement::list_procurements_page,
            commands::procurement::list_procurements_by_client,
            commands::dashboard::dashboard_summary,
            commands::local_search::local_search,
            commands::procurement::get_procurement,
            commands::procurement::update_procurement,
            commands::procurement::delete_procurement,
            commands::procurement::mark_procurement_stored,
            commands::procurement::save_procurement_sync,
            commands::procurement::save_procurements_sync,
            commands::sync::add_sync_history,
            commands::sync::list_sync_history,
            commands::sync::mark_sync_synced,
            commands::sync::mark_sync_failed,
            commands::sticky_note::create_sticky_note,
            commands::sticky_note::list_sticky_notes,
            commands::sticky_note::update_sticky_note,
            commands::sticky_note::delete_sticky_note,
            commands::sticky_note::delete_all_sticky_notes,
            commands::sticky_note::mark_sticky_note_stored,
            commands::sticky_note::save_sticky_note_sync,
            commands::event::save_event,
            commands::event::save_event_sync,
            commands::event::list_events,
            commands::event::delete_event,
            commands::event::mark_event_stored,
            commands::background_task::start_background_task,
            commands::background_task::update_task_progress,
            commands::background_task::complete_background_task,
            commands::background_task::fail_background_task,
            commands::background_task::cancel_background_task,
            commands::background_task::get_task_snapshot,
            commands::backup::create_local_backup,
            commands::backup::list_local_backups,
            commands::backup::restore_local_backup,
            commands::backup::pick_backup_file,
            commands::backup::restart_app,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
