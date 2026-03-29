use serde::Serialize;

#[derive(Debug, Serialize, Clone)]
pub struct ConsumableInfo {
    pub label: String,
    pub consumable_type: String, // "ink", "printhead"
    pub color: String,           // "CyanMagentaYellow", "Black", "Cyan", etc.
    pub level_pct: i32,          // 0-100, or -1 if N/A
    pub state: String,           // "ok", "low", "veryLow", "empty"
}

#[derive(Debug, Serialize, Clone)]
pub struct ConsumablesData {
    pub consumables: Vec<ConsumableInfo>,
}
