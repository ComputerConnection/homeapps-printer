use serde::Serialize;

#[derive(Debug, Serialize, Clone)]
pub struct PrintJob {
    pub job_url: String,
    pub job_name: String,
    pub job_state: String, // "processing", "completed", "canceled", "aborted"
    pub pages_completed: u32,
    pub pages_total: u32,
    pub job_source: String,
    pub impressions: u32,
}
