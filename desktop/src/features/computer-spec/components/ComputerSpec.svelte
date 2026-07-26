<script lang="ts">
  import { computerSpec } from "../stores/computer-spec.store";
</script>

<div class="mac-specs" style="margin-bottom: 0;">
  <div class="spec-row">
    <span class="spec-label">Processor</span>
    <span class="spec-value">
      {$computerSpec.cpuModel} ({$computerSpec.cores} Cores)
    </span>
  </div>
  <div class="spec-row">
    <span class="spec-label">Memory</span>
    <span class="spec-value">{$computerSpec.ramGb}</span>
  </div>
  <div class="spec-row">
    <span class="spec-label">Serial Number</span>
    <span class="spec-value">{$computerSpec.serialNumber}</span>
  </div>
  <div class="spec-row">
    <span class="spec-label">System OS</span>
    <span class="spec-value"
      >{$computerSpec.osDetail} ({$computerSpec.arch})</span
    >
  </div>
</div>
