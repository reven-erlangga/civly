use base64::engine::general_purpose;
use base64::Engine;

pub fn get_macos_wallpaper_path() -> Option<String> {
    let output = std::process::Command::new("osascript")
        .args(["-e", "tell application \"Finder\" to get POSIX path of (desktop picture as alias)"])
        .output()
        .ok()?;
    let path = String::from_utf8_lossy(&output.stdout).trim().to_string();
    if !path.is_empty() {
        Some(path)
    } else {
        None
    }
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

    let meta = std::fs::metadata(path).ok()?;
    if meta.len() > 5 * 1024 * 1024 {
        return None;
    }

    let bytes = std::fs::read(path).ok()?;
    let mime = match path.extension().and_then(|e| e.to_str()).unwrap_or("") {
        "png" => "image/png",
        "gif" => "image/gif",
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
