use std::sync::{Arc, OnceLock};

use crate::models::system::ComputerDetails;

pub mod windows;
pub mod macos;
pub mod linux;

#[derive(Clone)]
pub struct SystemInfoService {
    details: Arc<OnceLock<ComputerDetails>>,
    fingerprint: Arc<OnceLock<String>>,
}

impl SystemInfoService {
    pub fn new() -> Self {
        Self {
            details: Arc::new(OnceLock::new()),
            fingerprint: Arc::new(OnceLock::new()),
        }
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
        let computer_name = if cfg!(target_os = "linux") {
            linux::get_linux_hostname()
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
        let cores =
            std::thread::available_parallelism()
                .map(|n| n.get())
                .unwrap_or(1);

        let (cpu_model, ram_gb, device_type, serial_number, os_detail, wallpaper) =
            if cfg!(target_os = "windows") {
                if let Some(info) = windows::get_windows_system_info() {
                    let wp = info
                        .wallpaper_path
                        .as_deref()
                        .and_then(windows::get_wallpaper_base64);
                    (
                        info.cpu_model
                            .unwrap_or_else(|| "Unknown Processor".to_string()),
                        info.ram_gb.unwrap_or_else(|| "Unknown RAM".to_string()),
                        info.device_type.unwrap_or_else(|| "desktop".to_string()),
                        info.serial_number.unwrap_or_else(|| "Unknown".to_string()),
                        info.os_detail.unwrap_or_else(|| "Unknown OS".to_string()),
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
            if let Some(info) = windows::get_windows_system_info() {
                return format!(
                    "{}:{}:{}",
                    info.machine_uuid.unwrap_or_default(),
                    info.motherboard_serial.unwrap_or_default(),
                    info.cpu_id.unwrap_or_default()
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
