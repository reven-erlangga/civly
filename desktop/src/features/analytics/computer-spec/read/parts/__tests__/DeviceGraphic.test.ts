import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/svelte";
import DeviceGraphic from "../DeviceGraphic.svelte";

describe("DeviceGraphic", () => {
  afterEach(() => cleanup());

  it("renders an svg", () => {
    const { container } = render(DeviceGraphic, { props: { deviceType: "desktop" } });
    expect(container.querySelector("svg")).toBeTruthy();
  });

  it("renders image when wallpaper provided", () => {
    const { container } = render(DeviceGraphic, { props: { deviceType: "desktop", wallpaper: "http://x/w.jpg" } });
    expect(container.querySelector("image")).toBeTruthy();
  });

  it("uses gradient screen when specsDecent and no wallpaper", () => {
    const { container } = render(DeviceGraphic, { props: { deviceType: "desktop", specsDecent: true } });
    // linearGradient rendered in defs
    expect(container.querySelector("linearGradient")).toBeTruthy();
  });

  it("renders laptop branch when deviceType is laptop", () => {
    const { container } = render(DeviceGraphic, { props: { deviceType: "laptop" } });
    // laptop has the base path with the stand
    expect(container.querySelector("path")).toBeTruthy();
  });
});
