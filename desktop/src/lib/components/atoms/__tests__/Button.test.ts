import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/svelte";
import type { Snippet } from "svelte";
import Button from "../Button.svelte";

afterEach(() => cleanup());

describe("Button", () => {
  it("renders with default props", () => {
    render(Button, { props: { children: (() => "Click me") as unknown as Snippet<[]> } });
    const btn = screen.getByRole("button");
    expect(btn).toBeTruthy();
    expect(btn.getAttribute("disabled")).toBeNull();
    expect(btn.getAttribute("type")).toBe("button");
  });

  it("applies variant class for primary", () => {
    render(Button, {
      props: { children: (() => "Primary") as unknown as Snippet<[]>, variant: "primary" },
    });
    expect(screen.getByRole("button").className).toContain(
      "bg-[var(--accent)]",
    );
  });

  it("applies variant class for danger", () => {
    render(Button, {
      props: { children: (() => "Danger") as unknown as Snippet<[]>, variant: "danger" },
    });
    expect(screen.getByRole("button").className).toContain(
      "hover:bg-red-500/15",
    );
  });

  it("applies variant class for ghost", () => {
    render(Button, {
      props: { children: (() => "Ghost") as unknown as Snippet<[]>, variant: "ghost" },
    });
    expect(screen.getByRole("button").className).toContain(
      "hover:bg-white/5",
    );
  });

  it("applies size class sm", () => {
    render(Button, { props: { children: (() => "Sm") as unknown as Snippet<[]>, size: "sm" } });
    expect(screen.getByRole("button").className).toContain("px-2.5");
  });

  it("applies size class md", () => {
    render(Button, { props: { children: (() => "Md") as unknown as Snippet<[]>, size: "md" } });
    expect(screen.getByRole("button").className).toContain("px-3");
  });

  it("applies size class lg", () => {
    render(Button, { props: { children: (() => "Lg") as unknown as Snippet<[]>, size: "lg" } });
    expect(screen.getByRole("button").className).toContain("px-4");
  });

  it("disabled prop disables the button", () => {
    render(Button, {
      props: { children: (() => "Disabled") as unknown as Snippet<[]>, disabled: true },
    });
    const btn = screen.getByRole("button");
    expect(btn.hasAttribute("disabled")).toBe(true);
  });

  it("onclick fires when clicked", async () => {
    const onclick = vi.fn();
    render(Button, { props: { children: (() => "Click") as unknown as Snippet<[]>, onclick } });
    await fireEvent.click(screen.getByRole("button"));
    expect(onclick).toHaveBeenCalledTimes(1);
  });

  it("title attribute is set", () => {
    render(Button, {
      props: { children: (() => "Titled") as unknown as Snippet<[]>, title: "My Button Title" },
    });
    expect(screen.getByRole("button").getAttribute("title")).toBe(
      "My Button Title",
    );
  });

  it("type attribute defaults to button", () => {
    render(Button, { props: { children: (() => "Default") as unknown as Snippet<[]> } });
    expect(screen.getByRole("button").getAttribute("type")).toBe("button");
  });

  it("type attribute is set to submit", () => {
    render(Button, {
      props: { children: (() => "Submit") as unknown as Snippet<[]>, type: "submit" },
    });
    expect(screen.getByRole("button").getAttribute("type")).toBe("submit");
  });

  it("type attribute is set to reset", () => {
    render(Button, {
      props: { children: (() => "Reset") as unknown as Snippet<[]>, type: "reset" },
    });
    expect(screen.getByRole("button").getAttribute("type")).toBe("reset");
  });
});
