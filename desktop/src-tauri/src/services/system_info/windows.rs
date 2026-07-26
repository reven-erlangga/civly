use base64::engine::general_purpose;
use base64::Engine;
use crate::models::system::WindowsSystemInfo;

pub fn get_windows_system_info() -> Option<WindowsSystemInfo> {
    let script = r#"
        $ErrorActionPreference = 'SilentlyContinue';
        $cpu = Get-CimInstance Win32_Processor;
        $ram = [math]::Round((Get-CimInstance Win32_PhysicalMemory | Measure-Object -Property Capacity -Sum).Sum / 1GB);
        $os = Get-CimInstance Win32_OperatingSystem;
        $bios = Get-CimInstance Win32_Bios;
        $battery = Get-CimInstance Win32_Battery -ErrorAction SilentlyContinue;
        $baseboard = Get-CimInstance Win32_BaseBoard;
        $csprod = Get-CimInstance Win32_ComputerSystemProduct;
        $wp = (Get-ItemProperty -Path 'HKCU:\Control Panel\Desktop\' -Name Wallpaper -ErrorAction SilentlyContinue).Wallpaper;
        @{
            cpu_model = if ($cpu) { $cpu.Name } else { $null };
            cpu_id = if ($cpu) { $cpu.ProcessorId } else { $null };
            ram_gb = if ($ram) { "$ram GB" } else { $null };
            os_detail = if ($os) { ($os.Caption + ' ' + $os.Version) -replace 'Microsoft ', '' } else { $null };
            serial_number = if ($bios) { $bios.SerialNumber } else { $null };
            machine_uuid = if ($csprod) { $csprod.UUID } else { $null };
            motherboard_serial = if ($baseboard) { $baseboard.SerialNumber } else { $null };
            device_type = if ($battery) { 'laptop' } else { 'desktop' };
            wallpaper_path = if ($wp) { $wp } else { $null }
        } | ConvertTo-Json -Compress
    "#;

    let output = std::process::Command::new("powershell")
        .args(&["-NoProfile", "-Command", script])
        .output()
        .ok()?;
    if !output.status.success() {
        return None;
    }

    let stdout = String::from_utf8_lossy(&output.stdout).trim().to_string();
    if stdout.is_empty() {
        return None;
    }

    serde_json::from_str(&stdout).ok()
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
