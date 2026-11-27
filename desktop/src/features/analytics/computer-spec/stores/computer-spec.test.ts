import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  formatRam,
  formatCpu,
  computerSpec,
  fetchComputerDetails,
  fetchComputerSummary,
} from "./computer-spec.stores";
import { get } from "svelte/store";

describe("formatRam", () => {
  it("returns Unknown for 0 GB", () => {
    expect(formatRam(0)).toBe("Unknown");
  });

  it("returns Unknown for negative values", () => {
    expect(formatRam(-1)).toBe("Unknown");
  });

  it("formats small values as GB", () => {
    expect(formatRam(8)).toBe("8 GB");
  });

  it("formats 1024 GB as 1.0 TB", () => {
    expect(formatRam(1024)).toBe("1.0 TB");
  });

  it("formats 2048 GB as 2.0 TB", () => {
    expect(formatRam(2048)).toBe("2.0 TB");
  });

  it("formats 512 GB correctly", () => {
    expect(formatRam(512)).toBe("512 GB");
  });

  it("formats fractional TB values", () => {
    expect(formatRam(1536)).toBe("1.5 TB");
  });
});

describe("formatCpu", () => {
  it("returns Unknown Processor for empty model", () => {
    expect(formatCpu("", 4)).toBe("Unknown Processor");
  });

  it("returns Unknown Processor for Unknown Processor string", () => {
    expect(formatCpu("Unknown Processor", 4)).toBe("Unknown Processor");
  });

  it("returns short CPU model untruncated", () => {
    const model = "Intel Core i7-10700K";
    expect(formatCpu(model, 8)).toBe(model);
  });

  it("truncates long CPU names over 40 chars", () => {
    const long =
      "Intel(R) Core(TM) i9-14900K CPU @ 6.00GHz with Very Long Suffix Here";
    const result = formatCpu(long, 24);
    expect(result.length).toBeLessThanOrEqual(42); // 40 + "..."
    expect(result.endsWith("...")).toBe(true);
  });

  it("handles exactly 40 char CPU name", () => {
    const model = "A".repeat(40);
    expect(formatCpu(model, 4)).toBe(model);
  });

  it("handles 41 char CPU name truncated", () => {
    const model = "A".repeat(41);
    const result = formatCpu(model, 4);
    expect(result).toBe("A".repeat(38) + "...");
    expect(result.length).toBe(41);
  });
});

describe("fetchComputerDetails", () => {
  beforeEach(() => {
    // Reset store to default before each test
    computerSpec.set({
      deviceType: "desktop",
      computerName: "My Computer",
      cpuModel: "Unknown Processor",
      cores: 1,
      ramGb: 0,
      serialNumber: "Unknown",
      osDetail: "Unknown OS",
      arch: "x86_64",
      os: "",
      username: "",
      wallpaper: null,
    });
  });

  it("updates store from Tauri invoke when successful", async () => {
    // Mock Tauri invoke
    const mockInvoke = vi.fn().mockResolvedValue({
      device_type: "laptop",
      computer_name: "My-PC",
      cpu_model: "Intel i7",
      cores: 8,
      ram_gb: "16 GB",
      serial_number: "SN123",
      os_detail: "Windows 11",
      arch: "x64",
      os: "Windows",
      username: "user1",
      wallpaper: null,
    });

    vi.doMock("@tauri-apps/api/core", () => ({
      invoke: mockInvoke,
    }));

    await fetchComputerDetails();

    const spec = get(computerSpec);
    expect(spec.deviceType).toBe("laptop");
    expect(spec.computerName).toBe("My-PC");
    expect(spec.cpuModel).toBe("Intel i7");
    expect(spec.cores).toBe(8);
    expect(spec.ramGb).toBe(16);
    expect(spec.serialNumber).toBe("SN123");
    expect(spec.osDetail).toBe("Windows 11");
    expect(spec.arch).toBe("x64");
    expect(spec.os).toBe("Windows");
    expect(spec.username).toBe("user1");
  });

  it("gracefully handles Tauri invoke failure", async () => {
    const mockInvoke = vi.fn().mockRejectedValue(new Error("Tauri not available"));

    vi.doMock("@tauri-apps/api/core", () => ({
      invoke: mockInvoke,
    }));

    await fetchComputerDetails();

    // Store should remain with default values
    const spec = get(computerSpec);
    expect(spec.deviceType).toBe("desktop");
    expect(spec.computerName).toBe("My Computer");
  });

  it("parses ram_gb string to number correctly", async () => {
    const mockInvoke = vi.fn().mockResolvedValue({
      device_type: "desktop",
      computer_name: "PC",
      cpu_model: "AMD Ryzen",
      cores: 16,
      ram_gb: "32 GB",
      serial_number: "SN456",
      os_detail: "Ubuntu 22.04",
      wallpaper: null,
    });

    vi.doMock("@tauri-apps/api/core", () => ({
      invoke: mockInvoke,
    }));

    await fetchComputerDetails();

    const spec = get(computerSpec);
    expect(spec.ramGb).toBe(32);
  });

  it("handles wallpaper path from Tauri data", async () => {
    const mockInvoke = vi.fn().mockResolvedValue({
      device_type: "desktop",
      computer_name: "PC",
      cpu_model: "Intel",
      cores: 4,
      ram_gb: "8 GB",
      serial_number: "SN",
      os_detail: "macOS",
      wallpaper: "data:image/jpeg;base64,/9j/test",
    });

    vi.doMock("@tauri-apps/api/core", () => ({
      invoke: mockInvoke,
    }));

    await fetchComputerDetails();

    const spec = get(computerSpec);
    expect(spec.wallpaper).toBe("data:image/jpeg;base64,/9j/test");
  });
});

describe("fetchComputerSummary", () => {
  beforeEach(() => {
    computerSpec.set({
      deviceType: "desktop",
      computerName: "My Computer",
      cpuModel: "Unknown Processor",
      cores: 1,
      ramGb: 0,
      serialNumber: "Unknown",
      osDetail: "Unknown OS",
      arch: "x86_64",
      os: "",
      username: "",
      wallpaper: null,
    });
  });

  it("uses the cheap summary command and leaves expensive fields untouched", async () => {
    const mockInvoke = vi.fn().mockResolvedValue({
      computer_name: "WORK-PC",
      username: "budi",
      os: "Windows",
      arch: "x86_64",
      cores: 12,
    });
    vi.doMock("@tauri-apps/api/core", () => ({ invoke: mockInvoke }));

    await fetchComputerSummary();

    expect(mockInvoke).toHaveBeenCalledWith("get_computer_summary");
    const spec = get(computerSpec);
    expect(spec.computerName).toBe("WORK-PC");
    expect(spec.username).toBe("budi");
    expect(spec.os).toBe("Windows");
    expect(spec.cores).toBe(12);
    expect(spec.cpuModel).toBe("Unknown Processor");
    expect(spec.ramGb).toBe(0);
  });
});
