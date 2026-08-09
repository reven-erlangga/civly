import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/svelte";

const m = vi.hoisted(() => {
  const makeStore = <T,>(init: T) => {
    let value = init;
    const subs = new Set<(v: T) => void>();
    return {
      subscribe(fn: (v: T) => void) { fn(value); subs.add(fn); return () => subs.delete(fn); },
      set(v: T) { value = v; subs.forEach((f) => f(value)); },
    };
  };
  return {
    computerSpec: makeStore({
      cpuModel: "Intel Core i7", cores: 8, ramGb: 16, os: "Windows 11",
      osDetail: "Pro", arch: "x64", serialNumber: "SN-123", storage: "512GB",
    }),
  };
});

vi.mock("../../stores/computer-spec.stores", () => ({
  computerSpec: m.computerSpec,
  formatRam: (gb: number) => `${gb} GB`,
  formatCpu: (model: string, cores: number) => `${model} (${cores} cores)`,
}));

import ComputerSpec from "../ComputerSpec.svelte";

describe("ComputerSpec", () => {
  afterEach(() => cleanup());

  it("renders RAM and OS values", () => {
    render(ComputerSpec);
    expect(screen.getAllByText(/16 GB/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Windows 11/).length).toBeGreaterThan(0);
  });

  it("renders cpu value", () => {
    render(ComputerSpec);
    expect(screen.getAllByText(/Intel Core i7/).length).toBeGreaterThan(0);
  });
});
