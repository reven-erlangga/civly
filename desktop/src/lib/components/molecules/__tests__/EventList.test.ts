import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/svelte";
import EventList from "../EventList.svelte";

const events = [
  { id: "e1", title: "Rapat", day: 5, month: 8, year: 2026, location: "Ruang A" },
  { id: "e2", title: "Presentasi", day: 12, month: 8, year: 2026 },
];

describe("EventList", () => {
  afterEach(() => cleanup());

  it("renders title with event count", () => {
    render(EventList, { props: { events, title: "Agenda" } });
    expect(screen.getByText(/Agenda \(2\)/)).toBeTruthy();
  });

  it("renders event titles", () => {
    render(EventList, { props: { events } });
    expect(screen.getByText("Rapat")).toBeTruthy();
    expect(screen.getByText("Presentasi")).toBeTruthy();
  });

  it("calls onAddFollowUp when add button clicked", async () => {
    const onAddFollowUp = vi.fn();
    render(EventList, { props: { events, onAddFollowUp, addButtonLabel: "Tambah" } });
    await fireEvent.click(screen.getByRole("button", { name: /Tambah/i }));
    expect(onAddFollowUp).toHaveBeenCalled();
  });
});
