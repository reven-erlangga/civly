import { describe, it, expect, afterEach, vi } from "vitest";
import { render, fireEvent, cleanup } from "@testing-library/svelte";
import { tick } from "svelte";
import DateTimePicker from "./Index.svelte";

// Mock element.animate for Svelte transitions
if (typeof Element !== "undefined" && !Element.prototype.animate) {
  Element.prototype.animate = () => ({
    play: () => {},
    pause: () => {},
    cancel: () => {},
    finish: () => {},
    reverse: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
    currentTime: 0,
    playbackRate: 1,
    playState: "finished",
  }) as any;
}

afterEach(() => cleanup());

describe("DateTimePicker", () => {
  it("renders trigger button with default placeholder", () => {
    const { getByText } = render(DateTimePicker, { props: { mode: "date" } });
    expect(getByText(/Pilih/i)).toBeTruthy();
  });

  it("shows label when provided", () => {
    const { getByText } = render(DateTimePicker, {
      props: { mode: "date", label: "Tanggal Mulai" },
    });
    expect(getByText("Tanggal Mulai")).toBeTruthy();
  });

  it("opens dropdown on trigger click", async () => {
    const { getByText, container } = render(DateTimePicker, {
      props: { mode: "date" },
    });
    const trigger = container.querySelector("button")!;
    await fireEvent.click(trigger);
    await tick();

    // Dropdown should now be visible - header text is the current month/year
    const months = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
    expect(getByText((content) => months.some((m) => content.includes(m)))).toBeTruthy();
  });

  it("shows calendar grid when in date mode", async () => {
    const { getByText, container } = render(DateTimePicker, {
      props: { mode: "date" },
    });
    const trigger = container.querySelector("button")!;
    await fireEvent.click(trigger);
    await tick();

    // Calendar navigation header matches current month/year
    const months = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
    expect(getByText((content) => months.some((m) => content.includes(m)))).toBeTruthy();

    // Weekday headers visible
    expect(getByText("Sen")).toBeTruthy();
    expect(getByText("Sel")).toBeTruthy();
    expect(getByText("Rab")).toBeTruthy();
    expect(getByText("Kam")).toBeTruthy();
    expect(getByText("Jum")).toBeTruthy();
    expect(getByText("Sab")).toBeTruthy();
  });

  it("shows month navigation buttons", async () => {
    const { container } = render(DateTimePicker, {
      props: { mode: "date" },
    });
    const trigger = container.querySelector("button")!;
    await fireEvent.click(trigger);
    await tick();

    // Navigation buttons exist in the dropdown (ported to document.body)
    const buttons = document.body.querySelectorAll("button");
    expect(buttons.length).toBeGreaterThanOrEqual(3); // trigger + prev + next
  });

  it("shows weekday headers", async () => {
    const { getByText, container } = render(DateTimePicker, {
      props: { mode: "date" },
    });
    const trigger = container.querySelector("button")!;
    await fireEvent.click(trigger);
    await tick();

    expect(getByText("Min")).toBeTruthy();
    expect(getByText("Sen")).toBeTruthy();
    expect(getByText("Sel")).toBeTruthy();
    expect(getByText("Rab")).toBeTruthy();
    expect(getByText("Kam")).toBeTruthy();
    expect(getByText("Jum")).toBeTruthy();
    expect(getByText("Sab")).toBeTruthy();
  });

  it("shows quick presets sidebar in daterange mode", async () => {
    const { getByText, container } = render(DateTimePicker, {
      props: { mode: "daterange" },
    });
    const trigger = container.querySelector("button")!;
    await fireEvent.click(trigger);
    await tick();

    expect(getByText("Hari Ini")).toBeTruthy();
    expect(getByText("Kemarin")).toBeTruthy();
    expect(getByText("7 Hari Terakhir")).toBeTruthy();
    expect(getByText("Bulan Ini")).toBeTruthy();
  });

  it("shows the hour/minute selector (no native time input) in time mode", async () => {
    const onSelect = vi.fn();
    const { container } = render(DateTimePicker, {
      props: { mode: "time", value: "15:00", onSelect },
    });
    await fireEvent.click(container.querySelector("button")!);
    await tick();

    // The native time input is gone; the selector lists hours and minutes.
    expect(document.body.querySelector('input[type="time"]')).toBeNull();
    expect(document.body.textContent).toContain("PILIH WAKTU");

    const minutes = Array.from(document.body.querySelectorAll("button")).filter(
      (b) => b.textContent?.trim() === "30",
    );
    expect(minutes.length).toBeGreaterThan(0);
    await fireEvent.click(minutes[minutes.length - 1]);
    await tick();
    expect(onSelect).toHaveBeenCalledWith({ single: "15:30" });
  });

  it("disabled prop prevents opening", async () => {
    const { container } = render(DateTimePicker, {
      props: { mode: "date", disabled: true },
    });
    const trigger = container.querySelector("button")!;
    await fireEvent.click(trigger);
    await tick();

    // Dropdown should not appear
    const daysGrid = container.querySelector('[class*="grid-cols-7"]');
    expect(daysGrid).toBeFalsy();
  });

  it("displays formatted value when value is set (date mode)", () => {
    const { container } = render(DateTimePicker, {
      props: { mode: "date", value: "2026-07-26" },
    });
    const triggerSpan = container.querySelector("button span");
    expect(triggerSpan?.textContent).toContain("2026-07-26");
  });

  it("keeps the picked day in the local timezone (regression: 30 stored as 29)", async () => {
    const onSelect = vi.fn();
    const { container } = render(DateTimePicker, {
      props: { mode: "date", value: "2026-11-29", onSelect },
    });
    await fireEvent.click(container.querySelector("button")!);
    await tick();

    const day30 = Array.from(document.body.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "30" && b.className.includes("w-8 h-8"),
    );
    expect(day30).toBeTruthy();
    await fireEvent.click(day30!);
    await tick();

    expect(onSelect).toHaveBeenLastCalledWith({ single: "2026-11-30" });
  });

  it("parses a date-only value as that same local calendar day", async () => {
    const { container } = render(DateTimePicker, {
      props: { mode: "date", value: "2026-11-29" },
    });
    await fireEvent.click(container.querySelector("button")!);
    await tick();

    const active = Array.from(document.body.querySelectorAll("button")).filter((b) =>
      b.className.includes("bg-(--accent)"),
    );
    expect(active).toHaveLength(1);
    expect(active[0].textContent?.trim()).toBe("29");
  });
});