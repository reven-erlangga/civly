import { describe, it, expect, afterEach } from "vitest";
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

  it("shows time input in time mode", async () => {
    const { container } = render(DateTimePicker, {
      props: { mode: "time" },
    });
    const trigger = container.querySelector("button")!;
    await fireEvent.click(trigger);
    await tick();

    const timeInput = document.body.querySelector('input[type="time"]');
    expect(timeInput).toBeTruthy();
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
});
