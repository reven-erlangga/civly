<script lang="ts">
  let {
    label = "",
    active = false,
    onselect = () => {}
  } = $props<{
    label?: string;
    active?: boolean;
    onselect?: () => void;
  }>();
</script>

<button
  type="button"
  onclick={onselect}
  class="px-4 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer select-none text-[var(--text-main)] hover:bg-black/5 dark:hover:bg-white/5 {active ? 'bg-black/5 dark:bg-white/5 font-semibold text-[var(--accent)]' : 'opacity-70'}"
>
  {label}
</button>

