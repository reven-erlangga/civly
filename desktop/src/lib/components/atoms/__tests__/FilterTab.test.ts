import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/svelte";
import FilterTab from "../FilterTab.svelte";

describe("FilterTab", () => {
  afterEach(() => cleanup());

  it("renders label", () => {
    render(FilterTab, { props: { label: "Semua" } });
    expect(screen.getByText("Semua")).toBeTruthy();
  });

  it("calls onselect on click", async () => {
    const onselect = vi.fn();
    render(FilterTab, { props: { label: "A", onselect } });
    await fireEvent.click(screen.getByRole("button"));
    expect(onselect).toHaveBeenCalled();
  });

  it("applies active styling when active", () => {
    const { container } = render(FilterTab, { props: { label: "A", active: true } });
    expect(container.querySelector("button")?.className).toContain("bg-(--accent)");
  });

  it("applies inactive styling when not active", () => {
    const { container } = render(FilterTab, { props: { label: "A", active: false } });
    expect(container.querySelector("button")?.className).toContain("opacity-70");
  });
});
