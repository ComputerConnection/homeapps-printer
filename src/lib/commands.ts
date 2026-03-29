import { invoke } from "@tauri-apps/api/core";
import type {
  PrinterStatus,
  ConsumablesData,
  UsageData,
  MediaData,
  PrintCapabilities,
  PrintOptions,
  PrintJob,
  ScannerCapabilities,
  ScanOptions,
  FaxLogEntry,
  FaxConfig,
  DeviceInfo,
  PowerSettings,
} from "./types";

// Dashboard
export const getPrinterStatus = () =>
  invoke<PrinterStatus>("get_printer_status");

export const getConsumables = () =>
  invoke<ConsumablesData>("get_consumables");

export const getUsage = () =>
  invoke<UsageData>("get_usage");

export const getMedia = () =>
  invoke<MediaData>("get_media");

// Printing
export const getPrintCapabilities = () =>
  invoke<PrintCapabilities>("get_print_capabilities");

export const printFile = (options: PrintOptions) =>
  invoke<string>("print_file", { options });

// Scanning
export const getScannerCapabilities = () =>
  invoke<ScannerCapabilities>("get_scanner_capabilities");

export const startScan = (options: ScanOptions) =>
  invoke<string>("start_scan", { options });

export const getScanDocument = (jobUrl: string) =>
  invoke<number[]>("get_scan_document", { jobUrl });

// Jobs
export const getJobs = () =>
  invoke<PrintJob[]>("get_jobs");

export const cancelJob = (jobUrl: string) =>
  invoke<string>("cancel_job", { jobUrl });

// Fax
export const getFaxLog = () =>
  invoke<FaxLogEntry[]>("get_fax_log");

export const getFaxConfig = () =>
  invoke<FaxConfig>("get_fax_config");

// Settings
export const getDeviceInfo = () =>
  invoke<DeviceInfo>("get_device_info");

export const getPowerSettings = () =>
  invoke<PowerSettings>("get_power_settings");
