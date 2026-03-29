import { renderHook, waitFor, act } from "@testing-library/react";
import { invoke } from "@tauri-apps/api/core";
import { vi, describe, it, expect, beforeEach } from "vitest";
import { usePrintOptions } from "../usePrintOptions";

const mockInvoke = vi.mocked(invoke);

beforeEach(() => {
  mockInvoke.mockReset();
});

describe("usePrintOptions", () => {
  it("loads capabilities on mount", async () => {
    mockInvoke.mockResolvedValue({
      qualities: ["Draft", "Normal", "Best"],
      media_sizes: ["Letter", "A4"],
      media_types: ["Plain"],
      duplex_supported: true,
      borderless_supported: false,
      color_supported: true,
    });

    const { result } = renderHook(() => usePrintOptions());
    await waitFor(() => expect(result.current.capabilities).not.toBeNull());

    expect(result.current.capabilities?.qualities).toContain("Normal");
    expect(result.current.capabilities?.duplex_supported).toBe(true);
  });

  it("submitPrint calls invoke and sets result", async () => {
    mockInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === "get_print_capabilities") return { qualities: ["Normal"] };
      if (cmd === "print_file") return "Print job submitted: request id is HP-42";
      return {};
    });

    const { result } = renderHook(() => usePrintOptions());
    await waitFor(() => expect(result.current.capabilities).not.toBeNull());

    await act(async () => {
      await result.current.submitPrint({
        file_path: "/tmp/test.pdf",
        copies: 1,
        quality: "Normal",
        duplex: false,
        orientation: "portrait",
        borderless: false,
        color: true,
        media_size: "Letter",
      });
    });

    expect(result.current.result).toContain("Print job submitted");
    expect(result.current.printing).toBe(false);
  });

  it("handles print success correctly", async () => {
    mockInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === "get_print_capabilities") return { qualities: ["Normal"] };
      if (cmd === "print_file") return "Done";
      return {};
    });

    const { result } = renderHook(() => usePrintOptions());
    await waitFor(() => expect(result.current.capabilities).not.toBeNull());

    await act(async () => {
      await result.current.submitPrint({
        file_path: "/tmp/x.pdf",
        copies: 1,
        quality: "Normal",
        duplex: false,
        orientation: "portrait",
        borderless: false,
        color: true,
        media_size: "Letter",
      });
    });

    expect(result.current.result).toBe("Done");
    expect(result.current.error).toBeNull();
  });

  it("handles print error", async () => {
    mockInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === "get_print_capabilities") return { qualities: ["Normal"] };
      if (cmd === "print_file") throw new Error("Printer offline");
      return {};
    });

    const { result } = renderHook(() => usePrintOptions());
    await waitFor(() => expect(result.current.capabilities).not.toBeNull());

    await act(async () => {
      await result.current.submitPrint({
        file_path: "/tmp/test.pdf",
        copies: 1,
        quality: "Normal",
        duplex: false,
        orientation: "portrait",
        borderless: false,
        color: true,
        media_size: "Letter",
      });
    });

    expect(result.current.error).toContain("Printer offline");
    expect(result.current.result).toBeNull();
  });
});
