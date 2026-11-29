// Prevents additional console window on Windows in release, DO NOT REMOVE!!

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

// Use mimalloc as the global allocator
#[global_allocator]
static GLOBAL: mimalloc::MiMalloc = mimalloc::MiMalloc;

fn main() {
    // Release builds are GUI-subsystem (no console), so a startup panic would
    // exit silently. Persist it to a file so support can read the cause.
    std::panic::set_hook(Box::new(|info| {
        let location = info
            .location()
            .map(|l| format!("{}:{}:{}", l.file(), l.line(), l.column()))
            .unwrap_or_else(|| "unknown".to_string());
        let message = format!("panic at {location}\n{info}\n");
        let path = std::env::temp_dir().join("civly-panic.log");
        let _ = std::fs::write(&path, message);
    }));

    asset_management_app_lib::run();
}
