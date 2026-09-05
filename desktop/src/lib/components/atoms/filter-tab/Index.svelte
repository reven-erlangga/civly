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
  class="px-4 py-2 text-[calc(14px*var(--text-scale))] font-medium rounded-md transition-colors cursor-pointer select-none hover:bg-black/5 dark:hover:bg-white/5 {active ? 'bg-(--accent) text-white font-semibold shadow-(--shadow-accent-xs)' : 'opacity-70 text-[var(--text-main)]'}"
>
  {label}
</button>

