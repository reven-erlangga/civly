<script lang="ts">
    import { DynamicIcon } from "$lib/components/atoms/dynamic-icon";

    let {
        title = "",
        subtitle = "",
        icon = "",
        iconSize = 24,
        class: className = ""
    }: {
        title?: string;
        subtitle?: string;
        icon?: string;
        iconSize?: number;
        class?: string;
    } = $props();
</script>

<div class="flex flex-col items-center justify-center py-8 px-4 text-center gap-2 {className}">
    {#if icon}
        <div class="w-12 h-12 rounded-xl bg-(--accent)/10 text-(--accent) flex items-center justify-center mb-1 shrink-0">
            <DynamicIcon name={icon} size={iconSize} />
        </div>
    {/if}
    {#if title}
        <span class="text-[calc(13px*var(--text-scale))] font-extrabold text-(--text-main)">{title}</span>
    {/if}
    {#if subtitle}
        <span class="text-[calc(11px*var(--text-scale))] font-bold text-(--text-dim) leading-relaxed max-w-[240px]">{subtitle}</span>
    {/if}
</div>
