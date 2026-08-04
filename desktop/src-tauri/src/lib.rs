mod commands;
mod error;
mod models;
mod repositories;
mod services;
mod state;

use state::app_state::AppState;
use tauri::Manager;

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
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(|app| {
            let app_dir = app
                .path()
                .app_data_dir()
                .expect("failed to get app data dir");
            std::fs::create_dir_all(&app_dir).ok();
            let db_path = app_dir.join("civly.db").to_string_lossy().to_string();
            app.manage(AppState::new(&db_path));

            // Pre-warm caches in background
            let state = app.state::<AppState>();
            let svc = state.system_info.clone();
            std::thread::spawn(move || {
                svc.get_computer_details();
                svc.get_device_fingerprint();
            });

            #[cfg(any(windows, target_os = "linux"))]
            {
                use tauri_plugin_deep_link::DeepLinkExt;
                let _ = app.deep_link().register_all();
            }

            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::system::greet,
            commands::system::get_computer_details,
            commands::system::get_device_fingerprint,
            commands::system::queue_offline_data,
            commands::system::flush_sync_queue,
            commands::company::pop_sync_queue,
            commands::company::create_company,
            commands::company::list_companies,
            commands::company::get_company,
            commands::company::update_company,
            commands::company::delete_company,
            commands::company::mark_company_stored,
            commands::company::save_company_sync,
            commands::preference::set_preference,
            commands::preference::get_preference,
            commands::preference::get_all_preferences,
            commands::procurement::create_procurement,
            commands::procurement::list_procurements,
            commands::procurement::get_procurement,
            commands::procurement::update_procurement,
            commands::procurement::delete_procurement,
            commands::procurement::mark_procurement_stored,
            commands::procurement::save_procurement_sync,
            commands::sync::add_sync_history,
            commands::sync::list_sync_history,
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
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
