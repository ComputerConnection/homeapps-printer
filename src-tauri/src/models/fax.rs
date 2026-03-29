use serde::Serialize;

#[derive(Debug, Serialize, Clone)]
pub struct FaxLogEntry {
    pub caller_id: String,
    pub fax_number: String,
    pub timestamp: String,
    pub direction: String, // "sent", "received"
    pub result: String,    // "success", "failed"
    pub pages: u32,
    pub duration: String,
}

#[derive(Debug, Serialize, Clone)]
pub struct FaxConfig {
    pub fax_number: String,
    pub rings_to_answer: u32,
    pub auto_answer: bool,
    pub header_name: String,
    pub error_correction: bool,
    pub speed: String,
}
