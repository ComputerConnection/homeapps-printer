use serde::Serialize;

#[derive(Debug, Serialize, Clone)]
pub struct TrayInfo {
    pub tray_id: String,
    pub media_size: String,
    pub media_type: String,
    pub state: String, // "loaded", "empty", "unknown"
}

#[derive(Debug, Serialize, Clone)]
pub struct MediaData {
    pub trays: Vec<TrayInfo>,
}
