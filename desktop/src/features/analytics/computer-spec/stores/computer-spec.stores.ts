import { writable } from "svelte/store";
import type { ComputerSpec } from "../types/computer-spec.type";

const defaultSpec: ComputerSpec = {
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
};

export const computerSpec = writable<ComputerSpec>({ ...defaultSpec });

export async function fetchComputerDetails() {
  try {
    const { invoke } = await import("@tauri-apps/api/core");
    const details: Record<string, unknown> = await invoke(
      "get_computer_details",
    );
    computerSpec.set({
      deviceType: (details.device_type as string) || defaultSpec.deviceType,
      computerName:
        (details.computer_name as string) || defaultSpec.computerName,
      cpuModel: (details.cpu_model as string) || defaultSpec.cpuModel,
      cores: (details.cores as number) || defaultSpec.cores,
      ramGb: parseGb(details.ram_gb as string) ?? defaultSpec.ramGb,
      serialNumber:
        (details.serial_number as string) || defaultSpec.serialNumber,
      osDetail: (details.os_detail as string) || undefined,
      arch: (details.arch as string) || undefined,
      os: (details.os as string) || undefined,
      username: (details.username as string) || undefined,
      wallpaper: (details.wallpaper as string | null) ?? null,
    });
  } catch (err) {
    console.error("Failed to load computer details:", err);
  }
}

/** Cheap startup summary: env vars + core count, no OS shell probe. */
export async function fetchComputerSummary() {
  try {
    const { invoke } = await import("@tauri-apps/api/core");
    const summary: Record<string, unknown> = await invoke("get_computer_summary");
    computerSpec.update((prev) => ({
      ...prev,
      computerName:
        (summary.computer_name as string) || prev.computerName,
      username: (summary.username as string) || prev.username,
      os: (summary.os as string) || prev.os,
      arch: (summary.arch as string) || prev.arch,
      cores: (summary.cores as number) || prev.cores,
    }));
  } catch (err) {
    console.error("Failed to load computer summary:", err);
  }
}

function parseGb(val: string | undefined): number | null {
  if (!val) return null;
  const match = val.match(/([\d.]+)/);
  return match ? parseFloat(match[1]) : null;
}

/** Format RAM value for display */
export function formatRam(gb: number): string {
  if (gb <= 0) return "Unknown";
  if (gb >= 1024) return `${(gb / 1024).toFixed(1)} TB`;
  return `${gb} GB`;
}

/** Format CPU model with core count */
export function formatCpu(model: string, cores: number): string {
  if (!model || model === "Unknown Processor") return "Unknown Processor";
  // Truncate long CPU names gracefully
  const short = model.length > 40 ? model.substring(0, 38) + "..." : model;
  return short;
}
