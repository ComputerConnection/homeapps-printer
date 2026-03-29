// Matches Rust models

export interface PrinterStatus {
  status: string;
  status_category: string;
  alerts: PrinterAlert[];
}

export interface PrinterAlert {
  severity: string;
  code: string;
  description: string;
}

export interface ConsumableInfo {
  label: string;
  consumable_type: string;
  color: string;
  level_pct: number;
  state: string;
}

export interface ConsumablesData {
  consumables: ConsumableInfo[];
}

export interface UsageData {
  total_impressions: number;
  color_impressions: number;
  mono_impressions: number;
  duplex_sheets: number;
  jam_events: number;
  mispick_events: number;
  front_panel_cancel: number;
  ink_black_ml: number;
  ink_cyan_ml: number;
  ink_magenta_ml: number;
  ink_yellow_ml: number;
  scan_flatbed_count: number;
  scan_adf_count: number;
  copy_count: number;
  fax_send_count: number;
  fax_recv_count: number;
}

export interface TrayInfo {
  tray_id: string;
  media_size: string;
  media_type: string;
  state: string;
}

export interface MediaData {
  trays: TrayInfo[];
}

export interface PrintCapabilities {
  qualities: string[];
  media_sizes: string[];
  media_types: string[];
  duplex_supported: boolean;
  borderless_supported: boolean;
  color_supported: boolean;
}

export interface PrintOptions {
  file_path: string;
  copies: number;
  quality: string;
  duplex: boolean;
  orientation: string;
  borderless: boolean;
  color: boolean;
  media_size: string;
}

export interface PrintJob {
  job_url: string;
  job_name: string;
  job_state: string;
  pages_completed: number;
  pages_total: number;
  job_source: string;
  impressions: number;
}

export interface ScannerCapabilities {
  flatbed_max_width: number;
  flatbed_max_height: number;
  adf_max_width: number;
  adf_max_height: number;
  adf_capacity: number;
  flatbed_resolutions: number[];
  adf_resolutions: number[];
  color_modes: string[];
  formats: string[];
  adf_duplex: boolean;
}

export interface ScanOptions {
  source: string;
  resolution: number;
  color_mode: string;
  format: string;
  brightness: number;
  contrast: number;
}

export interface FaxLogEntry {
  caller_id: string;
  fax_number: string;
  timestamp: string;
  direction: string;
  result: string;
  pages: number;
  duration: string;
}

export interface FaxConfig {
  fax_number: string;
  rings_to_answer: number;
  auto_answer: boolean;
  header_name: string;
  error_correction: boolean;
  speed: string;
}

export interface DeviceInfo {
  model: string;
  serial: string;
  firmware_version: string;
  firmware_date: string;
  memory_mb: number;
  mac_address: string;
  ip_address: string;
  hostname: string;
  uuid: string;
}

export interface PowerSettings {
  quiet_mode: boolean;
  auto_off_minutes: number;
  sleep_delay_minutes: number;
}
