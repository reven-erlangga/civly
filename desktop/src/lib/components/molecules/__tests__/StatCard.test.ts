import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/svelte";
import StatCard from "../StatCard.svelte";

describe("StatCard", () => {
  afterEach(() => cleanup());

  it("renders label, value, and desc", () => {
    render(StatCard, { props: { label: "Total", value: "42", desc: "items" } });
    expect(screen.getByText("Total")).toBeTruthy();
    expect(screen.getByText("42")).toBeTruthy();
    expect(screen.getByText("items")).toBeTruthy();
  });

  it("applies lg size class", () => {
    const { container } = render(StatCard, { props: { label: "L", value: "1", size: "lg" } });
    const valueEl = container.querySelector(".font-extrabold.tracking-tight");
    expect(valueEl?.className).toContain("text-[calc(32px");
  });

  it("applies sm size class", () => {
    const { container } = render(StatCard, { props: { label: "L", value: "1", size: "sm" } });
    const valueEl = container.querySelector(".font-extrabold.tracking-tight");
    expect(valueEl?.className).toContain("text-[calc(18px");
  });

  it("renders icon snippet when provided", () => {
    const { container } = render(StatCard, {
      props: { label: "L", value: "1", icon: (() => "x") as any },
    });
    // The icon snippet is wrapped in a shrink-0 span
    expect(container.querySelector(".shrink-0")).toBeTruthy();
  });

  it("applies custom color style", () => {
    const { container } = render(StatCard, { props: { label: "L", value: "1", color: "red" } });
    const valueEl = container.querySelector(".font-extrabold.tracking-tight") as HTMLElement;
    expect(valueEl.style.color).toBe("red");
  });
});
