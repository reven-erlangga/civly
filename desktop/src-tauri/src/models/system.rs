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
