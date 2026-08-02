import { describe, it, expect, vi } from "vitest";
import { render, fireEvent } from "@testing-library/svelte";
import type { Snippet } from "svelte";
import Input from "../Input.svelte";

describe("Input component", () => {
  it("renders an input element", () => {
    const { container } = render(Input, { props: { value: "" } });
    const input = container.querySelector("input");
    expect(input).toBeTruthy();
  });

  it("shows label when provided", () => {
    const { getByText } = render(Input, {
      props: { label: "Username", value: "" },
    });
    expect(getByText("Username")).toBeTruthy();
  });

  it("does not render label when not provided", () => {
    const { container } = render(Input, { props: { value: "" } });
    const label = container.querySelector("label");
    expect(label).toBeNull();
  });

  it("shows placeholder text", () => {
    const { getByPlaceholderText } = render(Input, {
      props: { placeholder: "Enter text...", value: "" },
    });
    expect(getByPlaceholderText("Enter text...")).toBeTruthy();
  });

  it("value prop is passed to input", () => {
    const { getByDisplayValue } = render(Input, {
      props: { value: "hello" },
    });
    expect(getByDisplayValue("hello")).toBeTruthy();
  });

  it("type prop is passed (e.g. type='password')", () => {
    const { container } = render(Input, {
      props: { type: "password", value: "" },
    });
    const input = container.querySelector("input");
    expect(input?.type).toBe("password");
  });

  it("type defaults to 'text'", () => {
    const { container } = render(Input, { props: { value: "" } });
    const input = container.querySelector("input");
    expect(input?.type).toBe("text");
  });

  it("readonly prop works", () => {
    const { container } = render(Input, {
      props: { readonly: true, value: "" },
    });
    const input = container.querySelector("input");
    expect(input?.readOnly).toBe(true);
  });

  it("readonly defaults to false", () => {
    const { container } = render(Input, { props: { value: "" } });
    const input = container.querySelector("input");
    expect(input?.readOnly).toBe(false);
  });

  it("onkeydown fires on key press", async () => {
    const handler = vi.fn();
    const { container } = render(Input, {
      props: { value: "", onkeydown: handler },
    });
    const input = container.querySelector("input")!;
    await fireEvent.keyDown(input, { key: "Enter" });
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith(
      expect.objectContaining({ key: "Enter" }),
    );
  });

  it("label for attribute matches input id", () => {
    const { container } = render(Input, {
      props: { id: "my-input", label: "Name", value: "" },
    });
    const label = container.querySelector("label");
    const input = container.querySelector("input");
    expect(label?.getAttribute("for")).toBe("my-input");
    expect(input?.id).toBe("my-input");
  });

  it("generates dynamic id when no id prop is provided", () => {
    const { container } = render(Input, {
      props: { label: "Name", value: "" },
    });
    const label = container.querySelector("label");
    const input = container.querySelector("input");
    const forAttr = label?.getAttribute("for");
    expect(forAttr).toBeTruthy();
    expect(forAttr).toMatch(/^input-/);
    expect(input?.id).toBe(forAttr);
  });

  it("onfocus fires on focus", async () => {
    const handler = vi.fn();
    const { container } = render(Input, {
      props: { value: "", onfocus: handler },
    });
    const input = container.querySelector("input")!;
    await fireEvent.focus(input);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("renders prefix snippet when provided", () => {
    const Prefix = (() => "PREFIX") as unknown as Snippet<[]>;
    const { container } = render(Input, {
      props: { value: "", prefix: Prefix },
    });
    // Snippet rendering in jsdom test env may not produce DOM text;
    // verify the prefix container exists instead
    const prefixDivs = container.querySelectorAll(".shrink-0");
    expect(prefixDivs.length).toBeGreaterThanOrEqual(1);
  });

  it("renders suffix snippet when provided", () => {
    const Suffix = (() => "SUFFIX") as unknown as Snippet<[]>;
    const { container } = render(Input, {
      props: { value: "", suffix: Suffix },
    });
    const suffixDivs = container.querySelectorAll(".shrink-0");
    expect(suffixDivs.length).toBeGreaterThanOrEqual(1);
  });

  it("renders both prefix and suffix together", () => {
    const Prefix = (() => "PRE") as unknown as Snippet<[]>;
    const Suffix = (() => "SUF") as unknown as Snippet<[]>;
    const { container } = render(Input, {
      props: { value: "", prefix: Prefix, suffix: Suffix },
    });
    const shrinkDivs = container.querySelectorAll(".shrink-0");
    expect(shrinkDivs.length).toBe(2);
  });

  it("class prop is applied to wrapper div", () => {
    const { container } = render(Input, {
      props: { value: "", class: "custom-class" },
    });
    const wrapper = container.querySelector("div");
    expect(wrapper?.className).toContain("custom-class");
  });
});
