import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/svelte";
import Properties from "../Properties.svelte";

describe("Properties", () => {
  afterEach(() => cleanup());

  it("renders empty state when no item", () => {
    render(Properties, { props: { item: null } });
    expect(screen.getByText(/pilih item atau proyek/i)).toBeTruthy();
  });

  it("renders identity card with name and id", () => {
    render(Properties, {
      props: { item: { name: "Project Alpha", id: "abc-123" } },
    });
    expect(screen.getByText("Project Alpha")).toBeTruthy();
    expect(screen.getByText("abc-123")).toBeTruthy();
  });

  it("renders description when present", () => {
    render(Properties, {
      props: { item: { name: "P", id: "1", description: "A description" } },
    });
    expect(screen.getByText("A description")).toBeTruthy();
  });

  it("does not render description when absent", () => {
    render(Properties, {
      props: { item: { name: "P", id: "1" } },
    });
    // No detail-info section with a description label
    expect(screen.queryByText(/deskripsi/i)).toBeNull();
  });

  it("renders person in charge from user, officer, or manager", () => {
    render(Properties, {
      props: { item: { name: "P", id: "1", officer: { name: "Budi" } } },
    });
    expect(screen.getByText("Budi")).toBeTruthy();
  });

  it("renders status, priority, budget and deadline when provided", () => {
    render(Properties, {
      props: {
        item: {
          name: "P",
          id: "1",
          status: "Active",
          priority: "High",
          budget: 1000000,
          deadline: "2026-08-20",
        },
      },
    });
    expect(screen.getByText("Active")).toBeTruthy();
    expect(screen.getByText("High")).toBeTruthy();
    expect(screen.getByText(1000000)).toBeTruthy();
    expect(screen.getByText("2026-08-20")).toBeTruthy();
  });

  it("applies success styling for active/completed status", () => {
    render(Properties, {
      props: { item: { name: "P", id: "1", status: "completed" } },
    });
    const statusEl = screen.getByText("completed");
    expect(statusEl.getAttribute("style")).toContain("var(--color-success)");
  });

  it("applies warning styling for draft/maintenance status", () => {
    render(Properties, {
      props: { item: { name: "P", id: "1", status: "draft" } },
    });
    const statusEl = screen.getByText("draft");
    expect(statusEl.getAttribute("style")).toContain("var(--color-warning)");
  });

  it("applies danger styling for unknown status", () => {
    render(Properties, {
      props: { item: { name: "P", id: "1", status: "unknown" } },
    });
    const statusEl = screen.getByText("unknown");
    expect(statusEl.getAttribute("style")).toContain("var(--color-danger)");
  });

  it("renders lifecycle action buttons", () => {
    render(Properties, { props: { item: { name: "P", id: "1" } } });
    expect(screen.getByText("Ubah Atribut")).toBeTruthy();
    expect(screen.getByText("Lihat Audit Log")).toBeTruthy();
  });
});
