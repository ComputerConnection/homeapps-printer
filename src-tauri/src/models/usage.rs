use serde::Serialize;

#[derive(Debug, Serialize, Clone)]
pub struct UsageData {
    pub total_impressions: u64,
    pub color_impressions: u64,
    pub mono_impressions: u64,
    pub duplex_sheets: u64,
    pub jam_events: u64,
    pub mispick_events: u64,
    pub front_panel_cancel: u64,
    pub ink_black_ml: f64,
    pub ink_cyan_ml: f64,
    pub ink_magenta_ml: f64,
    pub ink_yellow_ml: f64,
    pub scan_flatbed_count: u64,
    pub scan_adf_count: u64,
    pub copy_count: u64,
    pub fax_send_count: u64,
    pub fax_recv_count: u64,
}

impl Default for UsageData {
    fn default() -> Self {
        Self {
            total_impressions: 0,
            color_impressions: 0,
            mono_impressions: 0,
            duplex_sheets: 0,
            jam_events: 0,
            mispick_events: 0,
            front_panel_cancel: 0,
            ink_black_ml: 0.0,
            ink_cyan_ml: 0.0,
            ink_magenta_ml: 0.0,
            ink_yellow_ml: 0.0,
            scan_flatbed_count: 0,
            scan_adf_count: 0,
            copy_count: 0,
            fax_send_count: 0,
            fax_recv_count: 0,
        }
    }
}
