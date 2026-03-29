import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { invoke } from "@tauri-apps/api/core";
import { vi, describe, it, expect, beforeEach } from "vitest";
import { JobQueuePage } from "../JobQueuePage";

const mockInvoke = vi.mocked(invoke);

const sampleJobs = [
  { job_url: "/Jobs/1", job_name: "report.pdf", job_state: "Processing", pages_completed: 2, pages_total: 5, job_source: "usb", impressions: 2 },
  { job_url: "/Jobs/2", job_name: "photo.jpg", job_state: "Completed", pages_completed: 1, pages_total: 1, job_source: "network", impressions: 1 },
  { job_url: "/Jobs/3", job_name: "letter.doc", job_state: "Canceled", pages_completed: 0, pages_total: 3, job_source: "", impressions: 0 },
];

beforeEach(() => {
  mockInvoke.mockReset();
});

describe("JobQueuePage", () => {
  it("shows loading spinner initially", () => {
    mockInvoke.mockReturnValue(new Promise(() => {}));
    render(<JobQueuePage />);
    expect(document.querySelector(".animate-spin")).toBeInTheDocument();
  });

  it("renders job list", async () => {
    mockInvoke.mockResolvedValue(sampleJobs);
    render(<JobQueuePage />);
    await waitFor(() => expect(screen.getByText("report.pdf")).toBeInTheDocument());
    expect(screen.getByText("photo.jpg")).toBeInTheDocument();
    expect(screen.getByText("3 total jobs")).toBeInTheDocument();
  });

  it("shows empty state when no jobs", async () => {
    mockInvoke.mockResolvedValue([]);
    render(<JobQueuePage />);
    await waitFor(() => expect(screen.getByText("No jobs found")).toBeInTheDocument());
  });

  it("renders filter buttons", async () => {
    mockInvoke.mockResolvedValue(sampleJobs);
    render(<JobQueuePage />);
    await waitFor(() => expect(screen.getByText("All")).toBeInTheDocument());
    // Filter buttons use "Processing", "Completing", etc - but job state badges also have "Processing"
    const processingElements = screen.getAllByText("Processing");
    expect(processingElements.length).toBeGreaterThanOrEqual(2); // filter button + job badge
    expect(screen.getByText("Completeing")).toBeInTheDocument();
  });

  it("shows cancel button for processing jobs", async () => {
    mockInvoke.mockResolvedValue(sampleJobs);
    render(<JobQueuePage />);
    await waitFor(() => expect(screen.getByText("report.pdf")).toBeInTheDocument());
    const cancelButtons = screen.getAllByRole("button", { name: "Cancel" });
    expect(cancelButtons.length).toBeGreaterThanOrEqual(1);
  });
});
