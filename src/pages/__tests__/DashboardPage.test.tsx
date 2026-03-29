import { render, screen, waitFor } from "@testing-library/react";
import { invoke } from "@tauri-apps/api/core";
import { vi, describe, it, expect, beforeEach } from "vitest";
import { DashboardPage } from "../DashboardPage";

const mockInvoke = vi.mocked(invoke);

function mockAllDashboard(overrides: Record<string, unknown> = {}) {
  mockInvoke.mockImplementation(async (cmd: string) => {
    if (cmd === "get_printer_status")
      return overrides.status ?? { status: "idle", status_category: "ready", alerts: [] };
    if (cmd === "get_consumables")
      return overrides.consumables ?? {
        consumables: [
          { label: "Black", consumable_type: "ink", color: "Black", level_pct: 80, state: "ok" },
          { label: "Cyan", consumable_type: "ink", color: "Cyan", level_pct: 45, state: "ok" },
        ],
      };
    if (cmd === "get_usage")
      return overrides.usage ?? {
        total_impressions: 1500, color_impressions: 500, mono_impressions: 1000,
        duplex_sheets: 200, jam_events: 3, mispick_events: 0, front_panel_cancel: 0,
        scan_flatbed_count: 42, scan_adf_count: 0, copy_count: 10,
        fax_send_count: 5, fax_recv_count: 2,
        ink_black_ml: 0, ink_cyan_ml: 0, ink_magenta_ml: 0, ink_yellow_ml: 0,
      };
    if (cmd === "get_media")
      return overrides.media ?? {
        trays: [{ tray_id: "Tray 1", media_size: "Letter", media_type: "Plain", state: "loaded" }],
      };
    return {};
  });
}

beforeEach(() => {
  mockInvoke.mockReset();
});

describe("DashboardPage", () => {
  it("shows loading spinner initially", () => {
    mockInvoke.mockReturnValue(new Promise(() => {}));
    render(<DashboardPage />);
    expect(document.querySelector(".animate-spin")).toBeInTheDocument();
  });

  it("renders status badge after load", async () => {
    mockAllDashboard();
    render(<DashboardPage />);
    await waitFor(() => expect(screen.getByText("Idle")).toBeInTheDocument());
  });

  it("renders ink levels", async () => {
    mockAllDashboard();
    render(<DashboardPage />);
    await waitFor(() => expect(screen.getByText("Black")).toBeInTheDocument());
    expect(screen.getByText("80%")).toBeInTheDocument();
    expect(screen.getByText("Cyan")).toBeInTheDocument();
    expect(screen.getByText("45%")).toBeInTheDocument();
  });

  it("renders usage stats", async () => {
    mockAllDashboard();
    render(<DashboardPage />);
    await waitFor(() => expect(screen.getByText("1,500")).toBeInTheDocument());
    expect(screen.getByText("Total Prints")).toBeInTheDocument();
  });

  it("renders tray info", async () => {
    mockAllDashboard();
    render(<DashboardPage />);
    await waitFor(() => expect(screen.getByText("Tray 1")).toBeInTheDocument());
    expect(screen.getByText("loaded")).toBeInTheDocument();
  });

  it("displays error on failure", async () => {
    mockInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === "get_printer_status") throw new Error("Connection refused");
      if (cmd === "get_consumables") return { consumables: [] };
      if (cmd === "get_usage")
        return {
          total_impressions: 0, color_impressions: 0, mono_impressions: 0,
          duplex_sheets: 0, jam_events: 0, mispick_events: 0, front_panel_cancel: 0,
          scan_flatbed_count: 0, scan_adf_count: 0, copy_count: 0,
          fax_send_count: 0, fax_recv_count: 0,
          ink_black_ml: 0, ink_cyan_ml: 0, ink_magenta_ml: 0, ink_yellow_ml: 0,
        };
      if (cmd === "get_media") return { trays: [] };
      return {};
    });
    render(<DashboardPage />);
    await waitFor(() => expect(screen.getByText(/Connection refused/)).toBeInTheDocument());
  });
});
