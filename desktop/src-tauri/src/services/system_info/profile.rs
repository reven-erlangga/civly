use crate::models::system::HardwareProfile;

/// Arguments wry passes by default on Windows. Passing custom
/// `additional_browser_args` replaces wry's defaults, so we must repeat them.
pub const WRY_DEFAULT_BROWSER_ARGS: &str =
    "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection";
pub const GPU_BROWSER_ARGS: &str = "--enable-gpu-rasterization --enable-zero-copy";

/// Detect the installed physical RAM in GiB (rounded). Cheap OS API calls only:
/// no PowerShell/WMI, no shelling out.
pub fn detect_ram_gb() -> Option<u64> {
    detect_ram_bytes().map(|bytes| (bytes as f64 / 1024.0 / 1024.0 / 1024.0).round() as u64)
}

#[cfg(target_os = "windows")]
fn detect_ram_bytes() -> Option<u64> {
    use windows_sys::Win32::System::SystemInformation::{GlobalMemoryStatusEx, MEMORYSTATUSEX};

    let mut status: MEMORYSTATUSEX = unsafe { std::mem::zeroed() };
    status.dwLength = std::mem::size_of::<MEMORYSTATUSEX>() as u32;
    // SAFETY: `status` is a valid, properly sized MEMORYSTATUSEX buffer.
    let ok = unsafe { GlobalMemoryStatusEx(&mut status) };
    if ok != 0 {
        Some(status.ullTotalPhys)
    } else {
        None
    }
}

#[cfg(target_os = "linux")]
fn detect_ram_bytes() -> Option<u64> {
    let content = std::fs::read_to_string("/proc/meminfo").ok()?;
    let line = content.lines().find(|l| l.starts_with("MemTotal:"))?;
    let kb: u64 = line
        .split_whitespace()
        .nth(1)
        .and_then(|v| v.parse().ok())?;
    Some(kb.saturating_mul(1024))
}

#[cfg(target_os = "macos")]
fn detect_ram_bytes() -> Option<u64> {
    let output = std::process::Command::new("sysctl")
        .args(["-n", "hw.memsize"])
        .output()
        .ok()?;
    if !output.status.success() {
        return None;
    }
    String::from_utf8_lossy(&output.stdout).trim().parse().ok()
}

#[cfg(not(any(target_os = "windows", target_os = "linux", target_os = "macos")))]
fn detect_ram_bytes() -> Option<u64> {
    None
}

/// Classify a device into a performance tier from CPU cores + installed RAM.
pub fn classify_tier(cores: usize, ram_gb: Option<u64>) -> &'static str {
    match ram_gb {
        Some(ram) => {
            if cores >= 8 && ram >= 8 {
                "high"
            } else if cores >= 4 && ram >= 4 {
                "medium"
            } else {
                "low"
            }
        }
        // Unknown RAM: fall back to cores only (same conservative behavior as
        // the previous frontend detector).
        None => {
            if cores >= 8 {
                "high"
            } else if cores >= 4 {
                "medium"
            } else {
                "low"
            }
        }
    }
}

/// Parse a persisted/user-selected performance mode. `auto`/empty/invalid
/// returns `None` (auto-detect).
pub fn parse_tier_override(value: Option<&str>) -> Option<&'static str> {
    match value?.trim().to_ascii_lowercase().as_str() {
        "low" => Some("low"),
        "medium" => Some("medium"),
        "high" => Some("high"),
        _ => None,
    }
}

/// Parse `CIVLY_GPU_FLAGS` (diagnostic escape hatch).
pub fn parse_gpu_env_override(value: Option<&str>) -> Option<bool> {
    let raw = value?.trim().to_ascii_lowercase();
    if raw.is_empty() {
        return None;
    }
    match raw.as_str() {
        "1" | "true" | "on" | "yes" | "enable" | "enabled" => Some(true),
        "0" | "false" | "off" | "no" | "disable" | "disabled" => Some(false),
        _ => None,
    }
}

pub fn env_gpu_override() -> Option<bool> {
    parse_gpu_env_override(std::env::var("CIVLY_GPU_FLAGS").ok().as_deref())
}

/// Resolve the effective hardware profile from hardware values, an optional
/// persisted tier override and an optional env override.
pub fn resolve_hardware_profile(
    cores: usize,
    ram_gb: Option<u64>,
    tier_override: Option<&str>,
    env_override: Option<bool>,
) -> HardwareProfile {
    let detected = classify_tier(cores, ram_gb);
    let effective = parse_tier_override(tier_override).unwrap_or(detected);
    let gpu_flags_enabled = env_override.unwrap_or(effective == "high");
    HardwareProfile {
        tier: effective.to_string(),
        detected_tier: detected.to_string(),
        cores,
        ram_gb,
        gpu_flags_enabled,
    }
}

/// Build the WebView2 browser argument string. Always contains wry's default
/// args; GPU rasterization/zero-copy are appended only when enabled.
pub fn browser_args_for(tier: &str, gpu_flags_enabled: bool) -> String {
    if gpu_flags_enabled {
        format!("{} {}", WRY_DEFAULT_BROWSER_ARGS, GPU_BROWSER_ARGS)
    } else {
        let _ = tier;
        WRY_DEFAULT_BROWSER_ARGS.to_string()
    }
}

/// JavaScript injected before page scripts run so `perf.ts` can synchronously
/// read the Rust-decided tier/profile.
pub fn initialization_script(profile: &HardwareProfile) -> String {
    let json = serde_json::to_string(profile).unwrap_or_else(|_| "{}".to_string());
    format!("window.__CIVLY_HARDWARE__ = {json};")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn classify_tier_thresholds() {
        assert_eq!(classify_tier(8, Some(8)), "high");
        assert_eq!(classify_tier(7, Some(16)), "medium");
        assert_eq!(classify_tier(8, Some(7)), "medium");
        assert_eq!(classify_tier(4, Some(4)), "medium");
        assert_eq!(classify_tier(4, Some(3)), "low");
        assert_eq!(classify_tier(2, Some(16)), "low");
        assert_eq!(classify_tier(8, None), "high");
        assert_eq!(classify_tier(4, None), "medium");
        assert_eq!(classify_tier(2, None), "low");
    }

    #[test]
    fn override_and_env_resolution() {
        let auto = resolve_hardware_profile(4, Some(4), None, None);
        assert_eq!(auto.tier, "medium");
        assert_eq!(auto.detected_tier, "medium");
        assert!(!auto.gpu_flags_enabled);

        let forced = resolve_hardware_profile(4, Some(4), Some("high"), None);
        assert_eq!(forced.tier, "high");
        assert_eq!(forced.detected_tier, "medium");
        assert!(forced.gpu_flags_enabled);

        let env_off = resolve_hardware_profile(16, Some(32), Some("high"), Some(false));
        assert_eq!(env_off.tier, "high");
        assert!(!env_off.gpu_flags_enabled);

        let env_on = resolve_hardware_profile(2, Some(2), None, Some(true));
        assert_eq!(env_on.tier, "low");
        assert!(env_on.gpu_flags_enabled);

        let invalid = parse_tier_override(Some("auto"));
        assert!(invalid.is_none());
        assert_eq!(parse_gpu_env_override(Some("0")), Some(false));
        assert_eq!(parse_gpu_env_override(Some("true")), Some(true));
        assert_eq!(parse_gpu_env_override(Some("maybe")), None);
    }

    #[test]
    fn browser_args_keep_wry_defaults() {
        let high = browser_args_for("high", true);
        assert!(high.contains(WRY_DEFAULT_BROWSER_ARGS));
        assert!(high.contains("--enable-gpu-rasterization"));
        assert!(high.contains("--enable-zero-copy"));

        let low = browser_args_for("low", false);
        assert_eq!(low, WRY_DEFAULT_BROWSER_ARGS);
        assert!(!low.contains("--enable-gpu-rasterization"));
        assert!(!low.contains("--enable-zero-copy"));
    }

    #[test]
    fn init_script_contains_camel_case_profile() {
        let profile = resolve_hardware_profile(8, Some(16), None, None);
        let script = initialization_script(&profile);
        assert!(script.starts_with("window.__CIVLY_HARDWARE__ = "));
        assert!(script.contains("\"tier\":\"high\""));
        assert!(script.contains("\"ramGb\":16"));
        assert!(script.contains("\"gpuFlagsEnabled\":true"));
    }

    #[test]
    fn detect_ram_gb_returns_positive_when_available() {
        if let Some(ram) = detect_ram_gb() {
            assert!(ram > 0);
        }
    }
}
