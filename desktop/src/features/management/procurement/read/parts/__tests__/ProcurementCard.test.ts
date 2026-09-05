import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/svelte";
import ProcurementCard from "../ProcurementCard.svelte";
import { ProcurementStatus, ProcurementPriority } from "../../../shared/types/procurement.type";

const project = {
  id: "p1", name: "Jembatan", code: "PR-1", status: ProcurementStatus.Active,
  priority: ProcurementPriority.High, budget: 5000000, progress: 50,
};

describe("ProcurementCard", () => {
  afterEach(() => cleanup());

  it("renders project name", () => {
    render(ProcurementCard, { props: { project } });
    expect(screen.getByText("Jembatan")).toBeTruthy();
  });

  it("renders status and priority badges", () => {
    render(ProcurementCard, { props: { project } });
    expect(screen.getAllByText("Active").length).toBeGreaterThan(0);
    expect(screen.getAllByText("High").length).toBeGreaterThan(0);
  });

  it("calls onOpen on click", async () => {
    const onOpen = vi.fn();
    render(ProcurementCard, { props: { project, onOpen } });
    await fireEvent.click(screen.getByRole("button"));
    expect(onOpen).toHaveBeenCalledWith(project);
  });

  it("calls onContextMenu on right click", async () => {
    const onContextMenu = vi.fn();
    render(ProcurementCard, { props: { project, onContextMenu } });
    await fireEvent.contextMenu(screen.getByRole("button"));
    expect(onContextMenu).toHaveBeenCalled();
  });
});
