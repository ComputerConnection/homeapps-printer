use serde::Serialize;

#[derive(Debug, Serialize, Clone)]
pub struct PrinterStatus {
    pub status: String,        // "idle", "processing", "error", "offline"
    pub status_category: String,
    pub alerts: Vec<PrinterAlert>,
}

#[derive(Debug, Serialize, Clone)]
pub struct PrinterAlert {
    pub severity: String,
    pub code: String,
    pub description: String,
}

impl Default for PrinterStatus {
    fn default() -> Self {
        Self {
            status: "offline".to_string(),
            status_category: "offline".to_string(),
            alerts: vec![],
        }
    }
}
