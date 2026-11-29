<script lang="ts">
  import { computerSpec, formatRam, formatCpu } from "../stores/computer-spec.stores";
  import { Cpu, MemoryStick, Monitor, Waypoints, Fingerprint, HardDrive } from "@lucide/svelte";
  import { t } from "$lib/utils/i18n";

  let specs = $derived([
    {
      icon: Cpu,
      label: "Processor",
      value: formatCpu($computerSpec.cpuModel, $computerSpec.cores),
      detail: $computerSpec.cores > 0
        ? `${$computerSpec.cores} Core${$computerSpec.cores > 1 ? 's' : ''}`
        : "",
    },
    {
      icon: MemoryStick,
      label: "Memory (RAM)",
      value: formatRam($computerSpec.ramGb),
      detail: $computerSpec.ramGb > 0 ? `${$computerSpec.ramGb} GB` : "",
      progress: $computerSpec.ramGb > 0
        ? Math.min(($computerSpec.ramGb / 64) * 100, 100)
        : undefined,
    },
    {
      icon: Monitor,
      label: "Operating System",
      value: $computerSpec.os || "-",
      detail: $computerSpec.osDetail || "",
    },
    {
      icon: Waypoints,
      label: "Architecture",
      value: $computerSpec.arch || "-",
      detail: $computerSpec.arch ? "64-bit" : "",
    },
    {
      icon: Fingerprint,
      label: "Serial Number",
      value: $computerSpec.serialNumber || "-",
      detail: "",
    },
    {
      icon: HardDrive,
      label: "Storage",
      value: "-",
      detail: "",
    },
  ]);
</script>

<div class="specs-grid">
  {#each specs as spec}
    <div class="spec-card">
      <div class="spec-icon-wrap">
        <spec.icon size="18" />
      </div>
      <div class="spec-body">
        <span class="spec-value">{spec.value}</span>
        {#if spec.detail}
          <span class="spec-detail">{spec.detail}</span>
        {/if}
        {#if spec.progress !== undefined}
          <div class="progress-track">
            <div class="progress-bar" style="width: {spec.progress}%"></div>
          </div>
        {/if}
      </div>
    </div>
  {/each}
</div>

<style>
  .specs-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    width: 100%;
    margin-top: 4px;
  }

  .spec-card {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    padding: 14px;
    background: var(--bg-card);
    border: 1px solid var(--glass-border);
    border-radius: 14px;
    transition: all 0.2s ease;
  }

  .spec-card:hover {
    background: var(--bg-app);
    transform: translateY(-1px);
    box-shadow: var(--shadow-elevation-sm);
  }

  .spec-icon-wrap {
    width: 34px;
    height: 34px;
    min-width: 34px;
    border-radius: 10px;
    background: var(--accent-dim);
    color: var(--accent);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .spec-body {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    flex: 1;
  }

  .spec-value {
    font-size: calc(12.5px*var(--text-scale));
    font-weight: 800;
    color: var(--text-main);
    word-break: break-word;
    line-height: 1.3;
  }

  .spec-detail {
    font-size: calc(10px*var(--text-scale));
    font-weight: 600;
    color: var(--text-muted);
    margin-top: 1px;
  }

  .progress-track {
    height: 4px;
    background: rgba(255, 255, 255, 0.06);
    border-radius: 2px;
    overflow: hidden;
    margin-top: 6px;
  }

  .progress-bar {
    height: 100%;
    background: linear-gradient(90deg, var(--accent), #5e5ce6);
    border-radius: 2px;
    transition: width 0.6s ease;
  }
</style>
