import { renderHook, waitFor, act } from "@testing-library/react";
import { invoke } from "@tauri-apps/api/core";
import { vi, describe, it, expect, beforeEach } from "vitest";
import { useScan } from "../useScan";

const mockInvoke = vi.mocked(invoke);

beforeEach(() => {
  mockInvoke.mockReset();
});

describe("useScan", () => {
  it("loads capabilities on mount", async () => {
    mockInvoke.mockResolvedValue({
      flatbed_max_width: 2550,
      flatbed_max_height: 3508,
      flatbed_resolutions: [300, 600],
      adf_resolutions: [300],
      color_modes: ["Color"],
      formats: ["application/pdf"],
      adf_duplex: false,
    });

    const { result } = renderHook(() => useScan());
    await waitFor(() => expect(result.current.capabilities).not.toBeNull());
    expect(result.current.capabilities?.flatbed_max_width).toBe(2550);
  });

  it("executes multi-step scan flow", async () => {
    mockInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === "get_scanner_capabilities") return { flatbed_resolutions: [300] };
      if (cmd === "start_scan") return "https://printer/eSCL/ScanJobs/1";
      if (cmd === "get_scan_document") return [0xFF, 0xD8, 0xFF, 0xE0];
      return {};
    });

    const { result } = renderHook(() => useScan());
    await waitFor(() => expect(result.current.capabilities).not.toBeNull());

    await act(async () => {
      await result.current.executeScan({
        source: "Flatbed",
        resolution: 300,
        color_mode: "Color",
        format: "image/jpeg",
        brightness: 0,
        contrast: 0,
      });
    });

    expect(result.current.scanData).not.toBeNull();
    expect(result.current.scanning).toBe(false);
  });

  it("updates progress during scan", async () => {
    const progressValues: string[] = [];

    mockInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === "get_scanner_capabilities") return { flatbed_resolutions: [300] };
      if (cmd === "start_scan") return "https://printer/eSCL/ScanJobs/1";
      if (cmd === "get_scan_document") return [1, 2, 3];
      return {};
    });

    const { result } = renderHook(() => useScan());
    await waitFor(() => expect(result.current.capabilities).not.toBeNull());

    await act(async () => {
      const promise = result.current.executeScan({
        source: "Flatbed",
        resolution: 300,
        color_mode: "Color",
        format: "application/pdf",
        brightness: 0,
        contrast: 0,
      });
      progressValues.push(result.current.progress);
      await promise;
    });

    expect(result.current.progress).toBe("Scan complete!");
  });

  it("converts number[] to Uint8Array", async () => {
    mockInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === "get_scanner_capabilities") return { flatbed_resolutions: [300] };
      if (cmd === "start_scan") return "url";
      if (cmd === "get_scan_document") return [10, 20, 30, 40];
      return {};
    });

    const { result } = renderHook(() => useScan());
    await waitFor(() => expect(result.current.capabilities).not.toBeNull());

    await act(async () => {
      await result.current.executeScan({
        source: "Flatbed",
        resolution: 300,
        color_mode: "Color",
        format: "image/jpeg",
        brightness: 0,
        contrast: 0,
      });
    });

    expect(result.current.scanData).toBeInstanceOf(Uint8Array);
    expect(result.current.scanData?.[0]).toBe(10);
    expect(result.current.scanData?.length).toBe(4);
  });

  it("handles scan error", async () => {
    mockInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === "get_scanner_capabilities") return { flatbed_resolutions: [300] };
      if (cmd === "start_scan") throw new Error("Scanner busy");
      return {};
    });

    const { result } = renderHook(() => useScan());
    await waitFor(() => expect(result.current.capabilities).not.toBeNull());

    await act(async () => {
      await result.current.executeScan({
        source: "Flatbed",
        resolution: 300,
        color_mode: "Color",
        format: "application/pdf",
        brightness: 0,
        contrast: 0,
      });
    });

    expect(result.current.error).toContain("Scanner busy");
    expect(result.current.scanning).toBe(false);
  });
});
