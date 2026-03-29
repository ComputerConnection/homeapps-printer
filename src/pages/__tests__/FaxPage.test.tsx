import { render, screen, waitFor } from "@testing-library/react";
import { invoke } from "@tauri-apps/api/core";
import { vi, describe, it, expect, beforeEach } from "vitest";
import { FaxPage } from "../FaxPage";

const mockInvoke = vi.mocked(invoke);

beforeEach(() => {
  mockInvoke.mockReset();
});

describe("FaxPage", () => {
  it("shows loading spinner initially", () => {
    mockInvoke.mockReturnValue(new Promise(() => {}));
    render(<FaxPage />);
    expect(document.querySelector(".animate-spin")).toBeInTheDocument();
  });

  it("renders fax config after load", async () => {
    mockInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === "get_fax_log") return [];
      if (cmd === "get_fax_config")
        return { fax_number: "555-1234", rings_to_answer: 3, auto_answer: true, header_name: "ACME", error_correction: true, speed: "Fast" };
      return {};
    });

    render(<FaxPage />);
    await waitFor(() => expect(screen.getByText("555-1234")).toBeInTheDocument());
    expect(screen.getByText("ACME")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("renders log entries", async () => {
    mockInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === "get_fax_log")
        return [
          { caller_id: "John", fax_number: "555-0001", timestamp: "2024-01-15", direction: "sent", result: "success", pages: 2, duration: "1:30" },
          { caller_id: "Jane", fax_number: "555-0002", timestamp: "2024-01-16", direction: "received", result: "failed", pages: 0, duration: "" },
        ];
      if (cmd === "get_fax_config") return { fax_number: "", rings_to_answer: 5, auto_answer: false, header_name: "", error_correction: true, speed: "Fast" };
      return {};
    });

    render(<FaxPage />);
    await waitFor(() => expect(screen.getByText("555-0001")).toBeInTheDocument());
    expect(screen.getByText("555-0002")).toBeInTheDocument();
    expect(screen.getByText(/2 entries/)).toBeInTheDocument();
  });

  it("shows error when both requests fail", async () => {
    mockInvoke.mockRejectedValue(new Error("Network error"));
    render(<FaxPage />);
    await waitFor(() => expect(screen.getByText("Unable to retrieve fax data")).toBeInTheDocument());
  });
});
