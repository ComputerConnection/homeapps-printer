use serde::Serialize;

#[derive(Debug, Serialize, Clone)]
pub struct PrintCapabilities {
    pub qualities: Vec<String>,
    pub media_sizes: Vec<String>,
    pub media_types: Vec<String>,
    pub duplex_supported: bool,
    pub borderless_supported: bool,
    pub color_supported: bool,
}

impl Default for PrintCapabilities {
    fn default() -> Self {
        Self {
            qualities: vec![
                "Draft".to_string(),
                "Normal".to_string(),
                "Best".to_string(),
                "Marvelous".to_string(),
            ],
            media_sizes: vec!["Letter".to_string(), "A4".to_string(), "Legal".to_string()],
            media_types: vec!["Plain".to_string(), "Photo".to_string()],
            duplex_supported: true,
            borderless_supported: true,
            color_supported: true,
        }
    }
}

#[derive(Debug, serde::Deserialize)]
pub struct PrintOptions {
    pub file_path: String,
    pub copies: u32,
    pub quality: String,
    pub duplex: bool,
    pub orientation: String,
    pub borderless: bool,
    pub color: bool,
    pub media_size: String,
}
