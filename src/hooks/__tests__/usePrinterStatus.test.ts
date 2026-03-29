import { renderHook, waitFor, act } from "@testing-library/react";
import { invoke } from "@tauri-apps/api/core";
import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { usePrinterStatus } from "../usePrinterStatus";

const mockInvoke = vi.mocked(invoke);

beforeEach(() => {
  mockInvoke.mockReset();
});

describe("usePrinterStatus", () => {
  it("starts in loading state", () => {
    mockInvoke.mockReturnValue(new Promise(() => {})); // never resolves
    const { result } = renderHook(() => usePrinterStatus());
    expect(result.current.loading).toBe(true);
    expect(result.current.status).toBeNull();
  });

  it("fetches all data on mount", async () => {
    mockInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === "get_printer_status") return { status: "idle", status_category: "ready", alerts: [] };
      if (cmd === "get_consumables") return { consumables: [{ label: "Black", level_pct: 80 }] };
      if (cmd === "get_usage") return { total_impressions: 500 };
      if (cmd === "get_media") return { trays: [{ tray_id: "Tray 1", state: "loaded" }] };
      return {};
    });

    const { result } = renderHook(() => usePrinterStatus());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.status?.status).toBe("idle");
    expect(result.current.consumables?.consumables).toHaveLength(1);
    expect(result.current.usage?.total_impressions).toBe(500);
    expect(result.current.media?.trays).toHaveLength(1);
  });

  it("handles partial failure gracefully", async () => {
    mockInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === "get_printer_status") throw new Error("Network error");
      if (cmd === "get_consumables") return { consumables: [] };
      if (cmd === "get_usage") return { total_impressions: 0 };
      if (cmd === "get_media") return { trays: [] };
      return {};
    });

    const { result } = renderHook(() => usePrinterStatus());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.error).toBeTruthy();
    expect(result.current.consumables).not.toBeNull();
  });

  it("refresh reloads data", async () => {
    let callCount = 0;
    mockInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === "get_printer_status") {
        callCount++;
        return { status: callCount === 1 ? "idle" : "processing", status_category: "ready", alerts: [] };
      }
      return cmd === "get_consumables" ? { consumables: [] }
        : cmd === "get_usage" ? { total_impressions: 0 }
        : { trays: [] };
    });

    const { result } = renderHook(() => usePrinterStatus());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.status?.status).toBe("idle");

    await act(async () => {
      await result.current.refresh();
    });

    expect(result.current.status?.status).toBe("processing");
  });
});
