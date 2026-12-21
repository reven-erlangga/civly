use serde::{Deserialize, Serialize};

#[derive(Deserialize, Default)]
pub struct WindowsSystemInfo {
    pub cpu_model: Option<String>,
    pub cpu_id: Option<String>,
    pub ram_gb: Option<String>,
    pub os_detail: Option<String>,
    pub serial_number: Option<String>,
    pub machine_uuid: Option<String>,
    pub motherboard_serial: Option<String>,
    pub device_type: Option<String>,
    #[serde(default)]
    pub wallpaper_path: Option<String>,
}

#[derive(Serialize, Clone)]
pub struct ComputerSummary {
    pub computer_name: String,
    pub username: String,
    pub os: String,
    pub arch: String,
    pub cores: usize,
}

#[derive(Serialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct HardwareProfile {
    pub tier: String,
    pub detected_tier: String,
    pub cores: usize,
    pub ram_gb: Option<u64>,
    pub gpu_flags_enabled: bool,
}

#[derive(Serialize, Clone)]
pub struct ComputerDetails {
    pub computer_name: String,
    pub username: String,
    pub os: String,
    pub arch: String,
    pub cores: usize,
    pub cpu_model: String,
    pub ram_gb: String,
    pub device_type: String,
    pub serial_number: String,
    pub os_detail: String,
    pub wallpaper: Option<String>,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_windows_system_info_default() {
        let info = WindowsSystemInfo::default();
        assert!(info.cpu_model.is_none());
        assert!(info.cpu_id.is_none());
        assert!(info.ram_gb.is_none());
        assert!(info.os_detail.is_none());
        assert!(info.serial_number.is_none());
        assert!(info.machine_uuid.is_none());
        assert!(info.motherboard_serial.is_none());
        assert!(info.device_type.is_none());
        assert!(info.wallpaper_path.is_none());
    }

    #[test]
    fn test_windows_system_info_deserialize_full() {
        let json = r#"{
            "cpu_model": "Intel(R) Core(TM) i7-10700K CPU @ 3.80GHz",
            "cpu_id": "BFEBFBFF000906ED",
            "ram_gb": "32 GB",
            "os_detail": "Windows 11 Pro 10.0.22631",
            "serial_number": "ABC123",
            "machine_uuid": "12345678-1234-1234-1234-123456789012",
            "motherboard_serial": "MB123456",
            "device_type": "desktop",
            "wallpaper_path": "C:\\Users\\test\\wallpaper.jpg"
        }"#;
        let info: WindowsSystemInfo = serde_json::from_str(json).unwrap();
        assert_eq!(info.cpu_model.unwrap(), "Intel(R) Core(TM) i7-10700K CPU @ 3.80GHz");
        assert_eq!(info.cpu_id.unwrap(), "BFEBFBFF000906ED");
        assert_eq!(info.ram_gb.unwrap(), "32 GB");
        assert_eq!(info.os_detail.unwrap(), "Windows 11 Pro 10.0.22631");
        assert_eq!(info.serial_number.unwrap(), "ABC123");
        assert_eq!(info.machine_uuid.unwrap(), "12345678-1234-1234-1234-123456789012");
        assert_eq!(info.motherboard_serial.unwrap(), "MB123456");
        assert_eq!(info.device_type.unwrap(), "desktop");
        assert_eq!(info.wallpaper_path.unwrap(), "C:\\Users\\test\\wallpaper.jpg");
    }

    #[test]
    fn test_windows_system_info_deserialize_partial() {
        let json = r#"{"cpu_model": "Intel i7", "ram_gb": "16 GB"}"#;
        let info: WindowsSystemInfo = serde_json::from_str(json).unwrap();
        assert_eq!(info.cpu_model.unwrap(), "Intel i7");
        assert_eq!(info.ram_gb.unwrap(), "16 GB");
        assert!(info.cpu_id.is_none());
        assert!(info.wallpaper_path.is_none());
    }

    #[test]
    fn test_windows_system_info_deserialize_empty() {
        let json = r#"{}"#;
        let info: WindowsSystemInfo = serde_json::from_str(json).unwrap();
        assert!(info.cpu_model.is_none());
        assert!(info.ram_gb.is_none());
    }

    #[test]
    fn test_windows_system_info_wallpaper_default() {
        let json = r#"{"cpu_model": "Intel i7"}"#;
        let info: WindowsSystemInfo = serde_json::from_str(json).unwrap();
        // wallpaper_path has #[serde(default)] so missing field defaults to None
        assert!(info.wallpaper_path.is_none());
    }

    #[test]
    fn test_computer_details_serialize() {
        let details = ComputerDetails {
            computer_name: "DESKTOP-TEST".into(),
            username: "testuser".into(),
            os: "Windows".into(),
            arch: "x86_64".into(),
            cores: 8,
            cpu_model: "Intel i7-10700K".into(),
            ram_gb: "32 GB".into(),
            device_type: "desktop".into(),
            serial_number: "ABC123".into(),
            os_detail: "Windows 11 Pro".into(),
            wallpaper: Some("data:image/jpeg;base64,/9j/4AAQ".into()),
        };
        let json = serde_json::to_string(&details).unwrap();
        let parsed: serde_json::Value = serde_json::from_str(&json).unwrap();
        assert_eq!(parsed["computer_name"], "DESKTOP-TEST");
        assert_eq!(parsed["username"], "testuser");
        assert_eq!(parsed["os"], "Windows");
        assert_eq!(parsed["arch"], "x86_64");
        assert_eq!(parsed["cores"], 8);
        assert_eq!(parsed["cpu_model"], "Intel i7-10700K");
        assert_eq!(parsed["ram_gb"], "32 GB");
        assert_eq!(parsed["device_type"], "desktop");
        assert_eq!(parsed["serial_number"], "ABC123");
        assert_eq!(parsed["os_detail"], "Windows 11 Pro");
        assert_eq!(parsed["wallpaper"], "data:image/jpeg;base64,/9j/4AAQ");
    }

    #[test]
    fn test_computer_details_serialize_no_wallpaper() {
        let details = ComputerDetails {
            computer_name: "DESKTOP".into(),
            username: "user".into(),
            os: "Linux".into(),
            arch: "aarch64".into(),
            cores: 4,
            cpu_model: "Unknown Processor".into(),
            ram_gb: "8 GB".into(),
            device_type: "laptop".into(),
            serial_number: "Unknown".into(),
            os_detail: "Ubuntu 22.04".into(),
            wallpaper: None,
        };
        let json = serde_json::to_string(&details).unwrap();
        let parsed: serde_json::Value = serde_json::from_str(&json).unwrap();
        assert_eq!(parsed["wallpaper"], serde_json::Value::Null);
    }

    #[test]
    fn test_computer_details_all_fields() {
        let details = ComputerDetails {
            computer_name: "PC-1".into(),
            username: "admin".into(),
            os: "macOS".into(),
            arch: "x86_64".into(),
            cores: 12,
            cpu_model: "Apple M2".into(),
            ram_gb: "16 GB".into(),
            device_type: "laptop".into(),
            serial_number: "SN12345".into(),
            os_detail: "macOS 14.0".into(),
            wallpaper: None,
        };
        assert_eq!(details.computer_name, "PC-1");
        assert_eq!(details.username, "admin");
        assert_eq!(details.os, "macOS");
        assert_eq!(details.arch, "x86_64");
        assert_eq!(details.cores, 12);
        assert_eq!(details.cpu_model, "Apple M2");
        assert_eq!(details.ram_gb, "16 GB");
        assert_eq!(details.device_type, "laptop");
        assert_eq!(details.serial_number, "SN12345");
        assert_eq!(details.os_detail, "macOS 14.0");
        assert!(details.wallpaper.is_none());
    }
}
