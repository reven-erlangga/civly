pub fn get_linux_hostname() -> String {
    std::fs::read_to_string("/proc/sys/kernel/hostname")
        .map(|s| s.trim().to_string())
        .or_else(|_| std::fs::read_to_string("/etc/hostname").map(|s| s.trim().to_string()))
        .unwrap_or_else(|_| "Linux Computer".to_string())
}

pub fn get_linux_system_info() -> (String, String, String, String, String, Option<String>) {
    let cpu_model = if let Ok(content) = std::fs::read_to_string("/proc/cpuinfo") {
        content.lines()
            .find(|line| line.starts_with("model name") || line.starts_with("Model"))
            .and_then(|line| line.find(':').map(|pos| line[pos + 1..].trim().to_string()))
            .unwrap_or_else(|| "Unknown Processor".to_string())
    } else {
        "Unknown Processor".to_string()
    };

    let ram_gb = if let Ok(content) = std::fs::read_to_string("/proc/meminfo") {
        content.lines()
            .find(|line| line.starts_with("MemTotal"))
            .and_then(|line| {
                line.find(':').and_then(|pos| {
                    let val = line[pos + 1..].trim();
                    let kb_str: String = val.chars().filter(|c| c.is_ascii_digit()).collect();
                    kb_str.parse::<u64>().ok().map(|kb| format!("{} GB", (kb as f64 / 1024.0 / 1024.0).round() as u64))
                })
            })
            .unwrap_or_else(|| "Unknown RAM".to_string())
    } else {
        "Unknown RAM".to_string()
    };

    let device_type = if std::path::Path::new("/sys/class/power_supply").read_dir().map(|mut d| d.any(|e| e.ok().map(|entry| entry.file_name().to_str().unwrap_or("").starts_with("BAT")).unwrap_or(false))).unwrap_or(false) {
        "laptop".to_string()
    } else {
        "desktop".to_string()
    };

    let os_detail = if let Ok(content) = std::fs::read_to_string("/etc/os-release") {
        content.lines()
            .find(|line| line.starts_with("PRETTY_NAME="))
            .map(|line| line.split('=').nth(1).unwrap_or("").replace('"', "").trim().to_string())
            .unwrap_or_else(|| "Linux".to_string())
    } else {
        "Linux".to_string()
    };

    let serial_number = std::fs::read_to_string("/sys/class/dmi/id/product_serial")
        .or_else(|_| std::fs::read_to_string("/sys/class/dmi/id/board_serial"))
        .map(|s| s.trim().to_string())
        .unwrap_or_else(|_| "Unknown".to_string());

    (cpu_model, ram_gb, device_type, serial_number, os_detail, None)
}

pub fn get_linux_fingerprint() -> (String, String, String) {
    let machine_uuid = std::fs::read_to_string("/sys/class/dmi/id/product_uuid")
        .or_else(|_| std::fs::read_to_string("/etc/machine-id"))
        .map(|s| s.trim().to_string())
        .unwrap_or_else(|_| "Unknown-Machine-UUID".to_string());

    let motherboard_serial = std::fs::read_to_string("/sys/class/dmi/id/board_serial")
        .map(|s| s.trim().to_string())
        .unwrap_or_else(|_| "Unknown-Motherboard-UUID".to_string());

    let cpu_id = if let Ok(content) = std::fs::read_to_string("/proc/cpuinfo") {
        content.lines()
            .find(|line| line.starts_with("flags"))
            .and_then(|line| line.find(':').map(|pos| {
                let flags = line[pos + 1..].trim();
                flags.split_whitespace().take(5).collect::<Vec<&str>>().join("-")
            }))
            .unwrap_or_else(|| "Unknown-CPU-ID".to_string())
    } else {
        "Unknown-CPU-ID".to_string()
    };

    (machine_uuid, motherboard_serial, cpu_id)
}
