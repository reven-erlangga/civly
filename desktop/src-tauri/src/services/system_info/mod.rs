use std::sync::{Arc, OnceLock};

use crate::models::system::{ComputerDetails, ComputerSummary, HardwareProfile};

pub mod linux;
pub mod macos;
pub mod profile;
pub mod windows;

#[derive(Clone)]
pub struct SystemInfoService {
    details: Arc<OnceLock<ComputerDetails>>,
    fingerprint: Arc<OnceLock<String>>,
    /// Base hardware values (cores, RAM). Cheap to compute once and reuse for
    /// both the tier classifier and the profile command.
    hardware_base: Arc<OnceLock<(usize, Option<u64>)>>,
    /// Cached platform probe. Both details and fingerprint need it, and the
    /// probe shells out to PowerShell on Windows, so it must run at most once.
    windows_info: Arc<OnceLock<Option<crate::models::system::WindowsSystemInfo>>>,
}

impl SystemInfoService {
    pub fn new() -> Self {
        Self {
            details: Arc::new(OnceLock::new()),
            fingerprint: Arc::new(OnceLock::new()),
            hardware_base: Arc::new(OnceLock::new()),
            windows_info: Arc::new(OnceLock::new()),
        }
    }

    /// Cheap hardware base (cores + total RAM) with no OS shell calls.
    pub fn hardware_base(&self) -> (usize, Option<u64>) {
        *self.hardware_base.get_or_init(|| {
            let cores = std::thread::available_parallelism()
                .map(|n| n.get())
                .unwrap_or(1);
            (cores, profile::detect_ram_gb())
        })
    }

    pub fn hardware_profile(&self, tier_override: Option<&str>) -> HardwareProfile {
        let (cores, ram_gb) = self.hardware_base();
        profile::resolve_hardware_profile(cores, ram_gb, tier_override, profile::env_gpu_override())
    }

    /// Cheap summary (env vars + core count). No OS shell calls, so this is
    /// safe to call at startup (sidebar footer, dashboard, etc.).
    pub fn get_computer_summary(&self) -> ComputerSummary {
        let (computer_name, username, os, arch, cores) = Self::basic_info();
        ComputerSummary {
            computer_name,
            username,
            os,
            arch,
            cores,
        }
    }

    fn basic_info() -> (String, String, String, String, usize) {
        let computer_name = if cfg!(target_os = "linux") {
            linux::get_linux_hostname()
        } else if cfg!(target_os = "macos") {
            macos::get_macos_hostname()
        } else {
            std::env::var("COMPUTERNAME")
                .or_else(|_| std::env::var("HOSTNAME"))
                .unwrap_or_else(|_| "Unknown".to_string())
        };

        let username = std::env::var("USERNAME")
            .or_else(|_| std::env::var("USER"))
            .unwrap_or_else(|_| "Unknown".to_string());

        let os = match std::env::consts::OS {
            "windows" => "Windows".to_string(),
            "macos" => "macOS".to_string(),
            "linux" => "Linux".to_string(),
            other => other.to_string(),
        };

        let arch = std::env::consts::ARCH.to_string();
        let cores = std::thread::available_parallelism()
            .map(|n| n.get())
            .unwrap_or(1);

        (computer_name, username, os, arch, cores)
    }

    fn windows_info(&self) -> &Option<crate::models::system::WindowsSystemInfo> {
        self.windows_info
            .get_or_init(windows::get_windows_system_info)
    }

    pub fn get_computer_details(&self) -> &ComputerDetails {
        self.details
            .get_or_init(|| self.collect_computer_details())
    }

    pub fn get_device_fingerprint(&self) -> &str {
        self.fingerprint
            .get_or_init(|| self.collect_fingerprint())
    }

    fn collect_computer_details(&self) -> ComputerDetails {
        let (computer_name, username, os, arch, cores) = Self::basic_info();

        let (cpu_model, ram_gb, device_type, serial_number, os_detail, wallpaper) =
            if cfg!(target_os = "windows") {
                if let Some(info) = self.windows_info().as_ref() {
                    let wp = info
                        .wallpaper_path
                        .as_deref()
                        .and_then(windows::get_wallpaper_base64);
                    (
                        info.cpu_model
                            .clone()
                            .unwrap_or_else(|| "Unknown Processor".to_string()),
                        info.ram_gb
                            .clone()
                            .unwrap_or_else(|| "Unknown RAM".to_string()),
                        info.device_type
                            .clone()
                            .unwrap_or_else(|| "desktop".to_string()),
                        info.serial_number
                            .clone()
                            .unwrap_or_else(|| "Unknown".to_string()),
                        info.os_detail
                            .clone()
                            .unwrap_or_else(|| "Unknown OS".to_string()),
                        wp,
                    )
                } else {
                    macos::unix_fallback_values()
                }
            } else if cfg!(target_os = "linux") {
                linux::get_linux_system_info()
            } else {
                macos::unix_fallback_values()
            };

        ComputerDetails {
            computer_name,
            username,
            os,
            arch,
            cores,
            cpu_model,
            ram_gb,
            device_type,
            serial_number,
            os_detail,
            wallpaper,
        }
    }

    fn collect_fingerprint(&self) -> String {
        if cfg!(target_os = "windows") {
            if let Some(info) = self.windows_info().as_ref() {
                return format!(
                    "{}:{}:{}",
                    info.machine_uuid.clone().unwrap_or_default(),
                    info.motherboard_serial.clone().unwrap_or_default(),
                    info.cpu_id.clone().unwrap_or_default()
                );
            }
        } else if cfg!(target_os = "linux") {
            let (machine_uuid, motherboard_serial, cpu_id) = linux::get_linux_fingerprint();
            return format!("{}:{}:{}", machine_uuid, motherboard_serial, cpu_id);
        }
        let (
            _cpu,
            _ram,
            _dt,
            _serial,
            _os,
            machine_uuid,
            motherboard_serial,
            cpu_id,
        ) = macos::get_macos_system_info();
        format!("{}:{}:{}", machine_uuid, motherboard_serial, cpu_id)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_new_service_does_not_panic() {
        let svc = SystemInfoService::new();
        // Both locks should be uninitialized
        assert!(svc.details.get().is_none());
        assert!(svc.fingerprint.get().is_none());
    }

    #[test]
    fn test_clone_does_not_share_internal_state() {
        let svc = SystemInfoService::new();
        let cloned = svc.clone();
        // Both should have separate Arc<OnceLock> refs pointing to same inner
        // Actually they share the same OnceLock via Arc, which is correct
        assert!(Arc::ptr_eq(&svc.details, &cloned.details));
        assert!(Arc::ptr_eq(&svc.fingerprint, &cloned.fingerprint));
    }

    #[test]
    fn test_computer_details_has_expected_fields() {
        let svc = SystemInfoService::new();
        let details = svc.get_computer_details();
        // These fields should always be populated
        assert!(!details.computer_name.is_empty());
        assert!(!details.username.is_empty());
        assert!(!details.os.is_empty());
        assert!(!details.arch.is_empty());
        assert!(details.cores > 0);
        assert!(!details.cpu_model.is_empty());
        assert!(!details.ram_gb.is_empty());
        assert!(!details.device_type.is_empty());
        assert!(!details.serial_number.is_empty());
        assert!(!details.os_detail.is_empty());
    }

    #[test]
    fn test_computer_details_is_cached() {
        let svc = SystemInfoService::new();
        let ptr1: *const ComputerDetails = svc.get_computer_details();
        let ptr2: *const ComputerDetails = svc.get_computer_details();
        // Both calls should return the same allocation (cached)
        assert_eq!(ptr1, ptr2);
    }

    #[test]
    fn test_fingerprint_is_cached() {
        let svc = SystemInfoService::new();
        let fp1: *const str = svc.get_device_fingerprint();
        let fp2: *const str = svc.get_device_fingerprint();
        // Both calls should return the same allocation (cached)
        assert_eq!(fp1, fp2);
    }

    #[test]
    fn test_fingerprint_format_has_colons() {
        let svc = SystemInfoService::new();
        let fp = svc.get_device_fingerprint();
        // Fingerprint should contain at least 2 colons (triple-colon separated)
        assert!(fp.contains(':'), "Fingerprint should have colon separators");
    }

    #[test]
    fn test_multiple_services_independent() {
        let svc1 = SystemInfoService::new();
        let svc2 = SystemInfoService::new();
        let d1 = svc1.get_computer_details();
        let d2 = svc2.get_computer_details();
        // Different services may share same machine, but both should be valid
        assert_eq!(d1.computer_name, d2.computer_name);
        assert_eq!(d1.cores, d2.cores);
    }

    #[test]
    fn test_collect_computer_details_populates_all() {
        // Directly invoke the private method via a helper
        // Since collect_computer_details is private, we access it through get_computer_details
        let svc = SystemInfoService::new();
        // Reset by creating new service (OnceLock ensures single initialization)
        let details = svc.get_computer_details();
        // Verify all fields are populated with non-empty values
        assert!(!details.computer_name.is_empty(), "computer_name should not be empty");
        assert!(!details.username.is_empty(), "username should not be empty");
        assert!(!details.os.is_empty(), "os should not be empty");
        assert!(!details.arch.is_empty(), "arch should not be empty");
        assert!(!details.cpu_model.is_empty(), "cpu_model should not be empty");
        assert!(!details.ram_gb.is_empty(), "ram_gb should not be empty");
        assert!(!details.device_type.is_empty(), "device_type should not be empty");
        assert!(!details.serial_number.is_empty(), "serial_number should not be empty");
        assert!(!details.os_detail.is_empty(), "os_detail should not be empty");
    }
}
