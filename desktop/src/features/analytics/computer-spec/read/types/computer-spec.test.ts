import { describe, it, expect } from "vitest";
import type { ComputerSpec } from "./computer-spec.type";

describe("ComputerSpec type", () => {
  it("allows a fully populated object", () => {
    const spec: ComputerSpec = {
      deviceType: "laptop",
      computerName: "My-PC",
      cpuModel: "Intel Core i7-10700K",
      cores: 8,
      ramGb: 16,
      serialNumber: "SN12345678",
      osDetail: "Windows 11 Pro",
      arch: "x86_64",
      os: "Windows",
      username: "user1",
      wallpaper: "data:image/jpeg;base64,/9j/4AAQ",
    };

    expect(spec.deviceType).toBe("laptop");
    expect(spec.computerName).toBe("My-PC");
    expect(spec.cpuModel).toBe("Intel Core i7-10700K");
    expect(spec.cores).toBe(8);
    expect(spec.ramGb).toBe(16);
    expect(spec.serialNumber).toBe("SN12345678");
    expect(spec.osDetail).toBe("Windows 11 Pro");
    expect(spec.arch).toBe("x86_64");
    expect(spec.os).toBe("Windows");
    expect(spec.username).toBe("user1");
    expect(spec.wallpaper).toBe("data:image/jpeg;base64,/9j/4AAQ");
  });

  it("allows an object with only required fields (optional fields omitted)", () => {
    const spec: ComputerSpec = {
      deviceType: "desktop",
      computerName: "Server-01",
      cpuModel: "AMD Ryzen 9",
      cores: 16,
      ramGb: 64,
      serialNumber: "SN87654321",
    };

    expect(spec.deviceType).toBe("desktop");
    expect(spec.computerName).toBe("Server-01");
    expect(spec.cpuModel).toBe("AMD Ryzen 9");
    expect(spec.cores).toBe(16);
    expect(spec.ramGb).toBe(64);
    expect(spec.serialNumber).toBe("SN87654321");
  });

  it("allows optional fields to be undefined", () => {
    const spec: ComputerSpec = {
      deviceType: "desktop",
      computerName: "VM-01",
      cpuModel: "Virtual CPU",
      cores: 2,
      ramGb: 4,
      serialNumber: "SN-VM-0001",
      osDetail: undefined,
      arch: undefined,
      os: undefined,
      username: undefined,
      wallpaper: undefined,
    };

    expect(spec.osDetail).toBeUndefined();
    expect(spec.arch).toBeUndefined();
    expect(spec.os).toBeUndefined();
    expect(spec.username).toBeUndefined();
    expect(spec.wallpaper).toBeUndefined();
  });

  it("allows wallpaper to be null", () => {
    const spec: ComputerSpec = {
      deviceType: "desktop",
      computerName: "No-Wall",
      cpuModel: "Intel",
      cores: 4,
      ramGb: 8,
      serialNumber: "SN-NW-001",
      wallpaper: null,
    };

    expect(spec.wallpaper).toBeNull();
  });

  it("preserves all property types as defined in the interface", () => {
    const spec: ComputerSpec = {
      deviceType: "tablet",
      computerName: "iPad-Pro",
      cpuModel: "Apple M2",
      cores: 8,
      ramGb: 8,
      serialNumber: "SN-TAB-002",
    };

    expect(typeof spec.deviceType).toBe("string");
    expect(typeof spec.computerName).toBe("string");
    expect(typeof spec.cpuModel).toBe("string");
    expect(typeof spec.cores).toBe("number");
    expect(typeof spec.ramGb).toBe("number");
    expect(typeof spec.serialNumber).toBe("string");
  });

  it("handles edge case values for numeric fields", () => {
    const spec: ComputerSpec = {
      deviceType: "server",
      computerName: "BigIron",
      cpuModel: "EPYC 7763",
      cores: 128,
      ramGb: 4096,
      serialNumber: "SN-EDGE-001",
    };

    expect(spec.cores).toBe(128);
    expect(spec.ramGb).toBe(4096);
  });

  it("handles empty string values for string fields", () => {
    const spec: ComputerSpec = {
      deviceType: "",
      computerName: "",
      cpuModel: "",
      cores: 0,
      ramGb: 0,
      serialNumber: "",
    };

    expect(spec.deviceType).toBe("");
    expect(spec.computerName).toBe("");
    expect(spec.cpuModel).toBe("");
    expect(spec.cores).toBe(0);
    expect(spec.ramGb).toBe(0);
    expect(spec.serialNumber).toBe("");
  });

  it("accepts long serial numbers", () => {
    const longSerial = "SN-" + "A".repeat(100);
    const spec: ComputerSpec = {
      deviceType: "desktop",
      computerName: "LongSN-PC",
      cpuModel: "Intel",
      cores: 4,
      ramGb: 16,
      serialNumber: longSerial,
    };

    expect(spec.serialNumber).toBe(longSerial);
    expect(spec.serialNumber.length).toBeGreaterThan(50);
  });

  it("accepts all optional fields set to empty string", () => {
    const spec: ComputerSpec = {
      deviceType: "desktop",
      computerName: "Test",
      cpuModel: "Test CPU",
      cores: 1,
      ramGb: 1,
      serialNumber: "SN-TEST",
      osDetail: "",
      arch: "",
      os: "",
      username: "",
      wallpaper: "",
    };

    expect(spec.osDetail).toBe("");
    expect(spec.arch).toBe("");
    expect(spec.os).toBe("");
    expect(spec.username).toBe("");
    expect(spec.wallpaper).toBe("");
  });
});
