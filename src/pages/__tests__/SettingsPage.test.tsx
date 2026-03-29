import { render, screen, waitFor } from "@testing-library/react";
import { invoke } from "@tauri-apps/api/core";
import { vi, describe, it, expect, beforeEach } from "vitest";
import { SettingsPage } from "../SettingsPage";

const mockInvoke = vi.mocked(invoke);

beforeEach(() => {
  mockInvoke.mockReset();
});

describe("SettingsPage", () => {
  it("shows loading spinner initially", () => {
    mockInvoke.mockReturnValue(new Promise(() => {}));
    render(<SettingsPage />);
    expect(document.querySelector(".animate-spin")).toBeInTheDocument();
  });

  it("renders device info after load", async () => {
    mockInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === "get_device_info")
        return {
          model: "HP Smart Tank 7602",
          serial: "ABC123",
          firmware_version: "2.0.1",
          firmware_date: "2024-01-01",
          memory_mb: 512,
          ip_address: "192.168.1.93",
          mac_address: "AA:BB:CC:DD:EE:FF",
          hostname: "printer-local",
          uuid: "uuid-123",
        };
      if (cmd === "get_power_settings")
        return { quiet_mode: false, auto_off_minutes: 480, sleep_delay_minutes: 5 };
      return {};
    });

    render(<SettingsPage />);
    await waitFor(() => expect(screen.getByText("HP Smart Tank 7602")).toBeInTheDocument());
    expect(screen.getByText("ABC123")).toBeInTheDocument();
    expect(screen.getByText("512 MB")).toBeInTheDocument();
  });

  it("renders power settings", async () => {
    mockInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === "get_device_info")
        return { model: "HP", serial: "X", firmware_version: "", firmware_date: "", memory_mb: 256, ip_address: "192.168.1.93", mac_address: "", hostname: "", uuid: "" };
      if (cmd === "get_power_settings")
        return { quiet_mode: true, auto_off_minutes: 120, sleep_delay_minutes: 10 };
      return {};
    });

    render(<SettingsPage />);
    await waitFor(() => expect(screen.getByText("On")).toBeInTheDocument());
    expect(screen.getByText("120 minutes")).toBeInTheDocument();
    expect(screen.getByText("10 minutes")).toBeInTheDocument();
  });

  it("shows print defaults section", async () => {
    mockInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === "get_device_info")
        return { model: "HP", serial: "X", firmware_version: "", firmware_date: "", memory_mb: 256, ip_address: "192.168.1.93", mac_address: "", hostname: "", uuid: "" };
      if (cmd === "get_power_settings")
        return { quiet_mode: false, auto_off_minutes: 480, sleep_delay_minutes: 5 };
      return {};
    });

    render(<SettingsPage />);
    await waitFor(() => expect(screen.getByText("Print Defaults")).toBeInTheDocument());
    expect(screen.getByText("HP_Smart_Tank_7600_series_8A9450")).toBeInTheDocument();
  });
});
