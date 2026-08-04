use base64::engine::general_purpose;
use base64::Engine;

pub fn get_macos_hostname() -> String {
    std::process::Command::new("scutil")
        .arg("--get")
        .arg("ComputerName")
        .output()
        .ok()
        .and_then(|o| {
            let name = String::from_utf8_lossy(&o.stdout).trim().to_string();
            if name.is_empty() { None } else { Some(name) }
        })
        .or_else(|| {
            std::process::Command::new("scutil")
                .arg("--get")
                .arg("LocalHostName")
                .output()
                .ok()
                .and_then(|o| {
                    let name = String::from_utf8_lossy(&o.stdout).trim().to_string();
                    if name.is_empty() { None } else { Some(name) }
                })
        })
        .or_else(|| std::env::var("HOSTNAME").ok())
        .unwrap_or_else(|| "My Mac".to_string())
}

pub fn get_macos_wallpaper_path() -> Option<String> {
    // 1. Try System Events osascript
    if let Ok(output) = std::process::Command::new("osascript")
        .args(["-e", "tell application \"System Events\" to get picture of current desktop"])
        .output()
    {
        let path = String::from_utf8_lossy(&output.stdout).trim().to_string();
        if !path.is_empty() && path != "missing value" && std::path::Path::new(&path).exists() {
            return Some(path);
        }
    }

    // 2. Try Finder osascript
    if let Ok(output) = std::process::Command::new("osascript")
        .args(["-e", "tell application \"Finder\" to get POSIX path of (desktop picture as alias)"])
        .output()
    {
        let path = String::from_utf8_lossy(&output.stdout).trim().to_string();
        if !path.is_empty() && path != "missing value" && std::path::Path::new(&path).exists() {
            return Some(path);
        }
    }

    // 3. Try reading macOS desktoppicture.db sqlite database
    if let Ok(home) = std::env::var("HOME") {
        let db_path = format!("{}/Library/Application Support/Dock/desktoppicture.db", home);
        if std::path::Path::new(&db_path).exists() {
            if let Ok(output) = std::process::Command::new("sqlite3")
                .args([&db_path, "SELECT value FROM data ORDER BY rowid DESC LIMIT 1;"])
                .output()
            {
                let file_name = String::from_utf8_lossy(&output.stdout).trim().to_string();
                if !file_name.is_empty() {
                    let full_path = if file_name.starts_with('/') {
                        file_name
                    } else {
                        format!("{}/{}", home, file_name)
                    };
                    if std::path::Path::new(&full_path).exists() {
                        return Some(full_path);
                    }
                }
            }
        }
    }

    // 4. Default macOS system wallpaper location
    let default_wallpapers = [
        "/System/Library/CoreServices/DefaultDesktop.heic",
        "/System/Library/Desktop Pictures/Sequoia.heic",
        "/System/Library/Desktop Pictures/Sonoma.heic",
        "/System/Library/Desktop Pictures/Ventura.heic",
    ];
    for default_path in default_wallpapers {
        if std::path::Path::new(default_path).exists() {
            return Some(default_path.to_string());
        }
    }

    None
}

pub fn get_macos_system_info() -> (String, String, String, String, String, String, String, String) {
    let cpu_ram = std::process::Command::new("sh")
        .args([
            "-c",
            "echo \"$(sysctl -n machdep.cpu.brand_string);$(($(sysctl -n hw.memsize) / 1024 / 1024 / 1024)) GB\"",
        ])
        .output()
        .ok();
    let (cpu_model, ram_gb) = match cpu_ram {
        Some(ref o) => {
            let s = String::from_utf8_lossy(&o.stdout);
            let mut parts = s.trim().split(';');
            (
                parts.next().unwrap_or("Unknown Processor").to_string(),
                parts.next().unwrap_or("Unknown RAM").to_string(),
            )
        }
        None => ("Unknown Processor".to_string(), "Unknown RAM".to_string()),
    };

    let device_type = std::process::Command::new("sh")
        .args(["-c", "sysctl -n hw.model | grep -qi book && echo laptop || echo desktop"])
        .output()
        .ok()
        .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string())
        .filter(|s| s == "laptop")
        .unwrap_or_else(|| "desktop".to_string());

    let serial = std::process::Command::new("sh")
        .args(["-c", "system_profiler SPHardwareDataType 2>/dev/null | awk '/Serial Number/ {print $4; exit}'"])
        .output()
        .ok()
        .and_then(|o| {
            let s = String::from_utf8_lossy(&o.stdout).trim().to_string();
            if s.is_empty() {
                None
            } else {
                Some(s)
            }
        })
        .unwrap_or_else(|| "Unknown".to_string());

    let os_detail = std::process::Command::new("sw_vers")
        .args(["-productVersion"])
        .output()
        .ok()
        .map(|o| format!("macOS {}", String::from_utf8_lossy(&o.stdout).trim()))
        .unwrap_or_else(|| "Unknown OS".to_string());

    let machine_uuid = std::process::Command::new("sh")
        .args(["-c", "system_profiler SPHardwareDataType 2>/dev/null | awk '/Hardware UUID/ {print $3; exit}'"])
        .output()
        .ok()
        .and_then(|o| {
            let s = String::from_utf8_lossy(&o.stdout).trim().to_string();
            if s.is_empty() {
                None
            } else {
                Some(s)
            }
        })
        .unwrap_or_else(|| "Unknown-Machine-UUID".to_string());

    let motherboard_serial = std::process::Command::new("sh")
        .args(["-c", "ioreg -l 2>/dev/null | grep IOPlatformSerialNumber | awk -F'\"' '{print $4}'"])
        .output()
        .ok()
        .and_then(|o| {
            let s = String::from_utf8_lossy(&o.stdout).trim().to_string();
            if s.is_empty() {
                None
            } else {
                Some(s)
            }
        })
        .unwrap_or_else(|| "Unknown-Motherboard-UUID".to_string());

    let cpu_id = std::process::Command::new("sysctl")
        .args(["-n", "machdep.cpu.signature"])
        .output()
        .ok()
        .and_then(|o| {
            let s = String::from_utf8_lossy(&o.stdout).trim().to_string();
            if s.is_empty() {
                None
            } else {
                Some(s)
            }
        })
        .unwrap_or_else(|| "Unknown-CPU-ID".to_string());

    (
        cpu_model, ram_gb, device_type, serial, os_detail, machine_uuid, motherboard_serial, cpu_id,
    )
}

pub fn get_wallpaper_base64(wallpaper_path: &str) -> Option<String> {
    let path = std::path::Path::new(wallpaper_path);
    if !path.exists() {
        return None;
    }

    let ext = path.extension().and_then(|e| e.to_str()).unwrap_or("").to_lowercase();

    // If wallpaper is HEIC (default format in modern macOS Sonoma/Sequoia), convert to temp jpeg using sips
    if ext == "heic" || ext == "heif" {
        let temp_dir = std::env::temp_dir();
        // Use a unique temp path so concurrent conversions don't collide.
        let target_jpg = temp_dir.join(format!(
            "mac_wallpaper_converted_{}.jpg",
            std::process::id()
        ));
        let status = std::process::Command::new("sips")
            .args(["-s", "format", "jpeg", wallpaper_path, "--out"])
            .arg(&target_jpg)
            .status()
            .ok()?;
        if status.success() && target_jpg.exists() {
            if let Ok(bytes) = std::fs::read(&target_jpg) {
                let _ = std::fs::remove_file(&target_jpg);
                return Some(format!(
                    "data:image/jpeg;base64,{}",
                    general_purpose::STANDARD.encode(&bytes)
                ));
            }
        }
    }

    let meta = std::fs::metadata(path).ok()?;
    if meta.len() > 10 * 1024 * 1024 {
        return None;
    }

    let bytes = std::fs::read(path).ok()?;
    let mime = match ext.as_str() {
        "png" => "image/png",
        "gif" => "image/gif",
        "webp" => "image/webp",
        _ => "image/jpeg",
    };
    Some(format!(
        "data:{};base64,{}",
        mime,
        general_purpose::STANDARD.encode(&bytes)
    ))
}

pub fn unix_fallback_values() -> (String, String, String, String, String, Option<String>) {
    let (
        cpu_model,
        ram_gb,
        device_type,
        serial_number,
        os_detail,
        _machine_uuid,
        _motherboard_serial,
        _cpu_id,
    ) = get_macos_system_info();
    let wallpaper = get_macos_wallpaper_path()
        .as_deref()
        .and_then(get_wallpaper_base64);
    (
        cpu_model,
        ram_gb,
        device_type,
        serial_number,
        os_detail,
        wallpaper,
    )
}
