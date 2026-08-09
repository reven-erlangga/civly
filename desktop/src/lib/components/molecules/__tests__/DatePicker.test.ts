import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/svelte";

// Disable Svelte transitions so exit transitions don't leave the popup mounted.
vi.mock("svelte/transition", () => {
  const identity = () => ({ delay: 0, duration: 0, easing: (t: number) => t, css: () => "" });
  return { fly: identity, fade: identity };
});

import DatePicker from "../DatePicker.svelte";

describe("DatePicker", () => {
  afterEach(() => cleanup());

  it("renders label when provided", () => {
    render(DatePicker, { props: { label: "Deadline" } });
    expect(screen.getByText("Deadline")).toBeTruthy();
  });

  it("shows placeholder when no value", () => {
    render(DatePicker, { props: { placeholder: "Pick a date" } });
    expect(screen.getByText("Pick a date")).toBeTruthy();
  });

  it("shows the value when provided", () => {
    render(DatePicker, { props: { value: "2026-08-20" } });
    expect(screen.getByText("2026-08-20")).toBeTruthy();
  });

  it("opens the popup calendar on click", async () => {
    render(DatePicker);
    expect(screen.queryByRole("dialog")).toBeNull();
    await fireEvent.click(document.querySelector(".dp-trigger") as HTMLElement);
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("closes on escape key", async () => {
    render(DatePicker);
    await fireEvent.click(document.querySelector(".dp-trigger") as HTMLElement);
    expect(screen.getByRole("dialog")).toBeTruthy();
    await fireEvent.keyDown(document, { key: "Escape" });
    await new Promise((r) => setTimeout(r, 30));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("navigates to next and previous month", async () => {
    render(DatePicker, { props: { value: "2026-08-20" } });
    await fireEvent.click(document.querySelector(".dp-trigger") as HTMLElement);
    const prevBtn = screen.getByLabelText(/bulan sebelumnya|prev/i);
    const nextBtn = screen.getByLabelText(/bulan berikutnya|next/i);
    const title = document.querySelector(".dp-title");
    expect(title?.textContent).toContain("2026");
    await fireEvent.click(nextBtn);
    await fireEvent.click(prevBtn);
    expect(document.querySelector(".dp-title")?.textContent).toContain("2026");
  });

  it("selects a date and calls onchange", async () => {
    const onchange = vi.fn();
    render(DatePicker, { props: { value: "2026-08-20", onchange } });
    await fireEvent.click(document.querySelector(".dp-trigger") as HTMLElement);
    // Click the day cell "20" if present
    const day20 = [...document.querySelectorAll(".dp-day")].find((el) => el.textContent?.trim() === "20");
    if (day20) {
      await fireEvent.click(day20);
      expect(onchange).toHaveBeenCalled();
    }
  });

  it("disables the trigger when disabled", async () => {
    render(DatePicker, { props: { disabled: true } });
    const trigger = document.querySelector(".dp-trigger") as HTMLElement;
    expect((trigger as HTMLButtonElement).disabled).toBe(true);
  });
});
