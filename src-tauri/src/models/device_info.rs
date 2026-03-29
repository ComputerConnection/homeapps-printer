use serde::Serialize;

#[derive(Debug, Serialize, Clone)]
pub struct DeviceInfo {
    pub model: String,
    pub serial: String,
    pub firmware_version: String,
    pub firmware_date: String,
    pub memory_mb: u32,
    pub mac_address: String,
    pub ip_address: String,
    pub hostname: String,
    pub uuid: String,
}

impl Default for DeviceInfo {
    fn default() -> Self {
        Self {
            model: "HP Smart Tank 7600 series".to_string(),
            serial: "TH4CA5B266".to_string(),
            firmware_version: String::new(),
            firmware_date: String::new(),
            memory_mb: 256,
            mac_address: String::new(),
            ip_address: "192.168.1.93".to_string(),
            hostname: String::new(),
            uuid: String::new(),
        }
    }
}

#[derive(Debug, Serialize, Clone)]
pub struct PowerSettings {
    pub quiet_mode: bool,
    pub auto_off_minutes: u32,
    pub sleep_delay_minutes: u32,
}
