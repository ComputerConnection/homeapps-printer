import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect } from "vitest";
import { Sidebar } from "../Sidebar";

function renderSidebar() {
  return render(
    <MemoryRouter>
      <Sidebar />
    </MemoryRouter>
  );
}

describe("Sidebar", () => {
  it("renders all nav items", () => {
    renderSidebar();
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Print")).toBeInTheDocument();
    expect(screen.getByText("Scan")).toBeInTheDocument();
    expect(screen.getByText("Jobs")).toBeInTheDocument();
    expect(screen.getByText("Fax")).toBeInTheDocument();
    expect(screen.getByText("Settings")).toBeInTheDocument();
  });

  it("renders the title", () => {
    renderSidebar();
    expect(screen.getByText("Smart Tank")).toBeInTheDocument();
    expect(screen.getByText("HP Smart Tank 7600")).toBeInTheDocument();
  });

  it("shows printer IP", () => {
    renderSidebar();
    expect(screen.getByText("192.168.1.93")).toBeInTheDocument();
  });
});
