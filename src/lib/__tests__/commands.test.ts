import { invoke } from "@tauri-apps/api/core";
import { vi, describe, it, expect, beforeEach } from "vitest";
import {
  getPrinterStatus,
  getConsumables,
  getUsage,
  getMedia,
  getPrintCapabilities,
  printFile,
  getScannerCapabilities,
  startScan,
  getScanDocument,
  getJobs,
  cancelJob,
  getFaxLog,
  getFaxConfig,
  getDeviceInfo,
  getPowerSettings,
} from "../commands";

const mockInvoke = vi.mocked(invoke);

beforeEach(() => {
  mockInvoke.mockReset();
});

describe("commands", () => {
  it("getPrinterStatus calls invoke correctly", async () => {
    mockInvoke.mockResolvedValue({ status: "idle", status_category: "ready", alerts: [] });
    const result = await getPrinterStatus();
    expect(mockInvoke).toHaveBeenCalledWith("get_printer_status");
    expect(result.status).toBe("idle");
  });

  it("getConsumables calls invoke correctly", async () => {
    mockInvoke.mockResolvedValue({ consumables: [] });
    await getConsumables();
    expect(mockInvoke).toHaveBeenCalledWith("get_consumables");
  });

  it("getUsage calls invoke correctly", async () => {
    mockInvoke.mockResolvedValue({ total_impressions: 100 });
    const result = await getUsage();
    expect(mockInvoke).toHaveBeenCalledWith("get_usage");
    expect(result.total_impressions).toBe(100);
  });

  it("getMedia calls invoke correctly", async () => {
    mockInvoke.mockResolvedValue({ trays: [] });
    await getMedia();
    expect(mockInvoke).toHaveBeenCalledWith("get_media");
  });

  it("getPrintCapabilities calls invoke correctly", async () => {
    mockInvoke.mockResolvedValue({ qualities: ["Normal"] });
    await getPrintCapabilities();
    expect(mockInvoke).toHaveBeenCalledWith("get_print_capabilities");
  });

  it("printFile calls invoke with options", async () => {
    const options = {
      file_path: "/tmp/test.pdf",
      copies: 1,
      quality: "Normal",
      duplex: false,
      orientation: "portrait",
      borderless: false,
      color: true,
      media_size: "Letter",
    };
    mockInvoke.mockResolvedValue("Print job submitted");
    await printFile(options);
    expect(mockInvoke).toHaveBeenCalledWith("print_file", { options });
  });

  it("getScannerCapabilities calls invoke correctly", async () => {
    mockInvoke.mockResolvedValue({ flatbed_max_width: 2550 });
    await getScannerCapabilities();
    expect(mockInvoke).toHaveBeenCalledWith("get_scanner_capabilities");
  });

  it("startScan calls invoke with options", async () => {
    const options = {
      source: "Flatbed",
      resolution: 300,
      color_mode: "Color",
      format: "application/pdf",
      brightness: 0,
      contrast: 0,
    };
    mockInvoke.mockResolvedValue("https://printer/eSCL/ScanJobs/1");
    await startScan(options);
    expect(mockInvoke).toHaveBeenCalledWith("start_scan", { options });
  });

  it("getScanDocument calls invoke with jobUrl", async () => {
    mockInvoke.mockResolvedValue([0, 1, 2]);
    await getScanDocument("https://printer/eSCL/ScanJobs/1");
    expect(mockInvoke).toHaveBeenCalledWith("get_scan_document", { jobUrl: "https://printer/eSCL/ScanJobs/1" });
  });

  it("getJobs calls invoke correctly", async () => {
    mockInvoke.mockResolvedValue([]);
    await getJobs();
    expect(mockInvoke).toHaveBeenCalledWith("get_jobs");
  });

  it("cancelJob calls invoke with jobUrl", async () => {
    mockInvoke.mockResolvedValue("Job canceled");
    await cancelJob("/Jobs/1");
    expect(mockInvoke).toHaveBeenCalledWith("cancel_job", { jobUrl: "/Jobs/1" });
  });

  it("getFaxLog and getFaxConfig call invoke correctly", async () => {
    mockInvoke.mockResolvedValue([]);
    await getFaxLog();
    expect(mockInvoke).toHaveBeenCalledWith("get_fax_log");

    mockInvoke.mockResolvedValue({ fax_number: "555" });
    await getFaxConfig();
    expect(mockInvoke).toHaveBeenCalledWith("get_fax_config");
  });

  it("getDeviceInfo and getPowerSettings call invoke correctly", async () => {
    mockInvoke.mockResolvedValue({ model: "HP" });
    await getDeviceInfo();
    expect(mockInvoke).toHaveBeenCalledWith("get_device_info");

    mockInvoke.mockResolvedValue({ quiet_mode: false });
    await getPowerSettings();
    expect(mockInvoke).toHaveBeenCalledWith("get_power_settings");
  });
});
