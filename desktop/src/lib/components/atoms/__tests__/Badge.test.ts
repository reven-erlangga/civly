import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/svelte";
import Badge from "../Badge.svelte";

describe("Badge", () => {
  afterEach(() => cleanup());

  it("applies default variant class", () => {
    const { container } = render(Badge);
    expect(container.querySelector("span")?.className).toContain("bg-zinc-500/10");
  });

  it("applies success variant class", () => {
    const { container } = render(Badge, { props: { variant: "success" } });
    expect(container.querySelector("span")?.className).toContain("bg-emerald-500/10");
  });

  it("applies danger variant class", () => {
    const { container } = render(Badge, { props: { variant: "danger" } });
    expect(container.querySelector("span")?.className).toContain("bg-red-500/10");
  });
});
