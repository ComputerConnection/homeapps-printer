use serde::Serialize;

#[derive(Debug, Serialize, Clone)]
pub struct ScannerCapabilities {
    pub flatbed_max_width: u32,
    pub flatbed_max_height: u32,
    pub adf_max_width: u32,
    pub adf_max_height: u32,
    pub adf_capacity: u32,
    pub flatbed_resolutions: Vec<u32>,
    pub adf_resolutions: Vec<u32>,
    pub color_modes: Vec<String>,
    pub formats: Vec<String>,
    pub adf_duplex: bool,
}

impl Default for ScannerCapabilities {
    fn default() -> Self {
        Self {
            flatbed_max_width: 2550,
            flatbed_max_height: 3508,
            adf_max_width: 2550,
            adf_max_height: 4200,
            adf_capacity: 35,
            flatbed_resolutions: vec![75, 100, 150, 200, 300, 600, 1200],
            adf_resolutions: vec![75, 100, 150, 200, 300],
            color_modes: vec!["Color".to_string(), "Grayscale8".to_string(), "BlackAndWhite1".to_string()],
            formats: vec!["application/pdf".to_string(), "image/jpeg".to_string()],
            adf_duplex: false,
        }
    }
}

#[derive(Debug, serde::Deserialize)]
pub struct ScanOptions {
    pub source: String,     // "Flatbed" or "Adf"
    pub resolution: u32,    // DPI
    pub color_mode: String, // "Color", "Grayscale8", "BlackAndWhite1"
    pub format: String,     // "application/pdf" or "image/jpeg"
    pub brightness: i32,    // -1000 to 1000
    pub contrast: i32,      // -1000 to 1000
}
