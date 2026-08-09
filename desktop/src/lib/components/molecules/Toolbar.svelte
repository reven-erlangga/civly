<script lang="ts">
    import type { Snippet } from "svelte";
    import Button from "../atoms/Button.svelte";
    import DynamicIcon from "../atoms/DynamicIcon.svelte";
    import { t } from "$lib/utils/i18n";

    interface Props {
        title?: string;
        subtitle?: string;
        icon?: string;
        onBack?: () => void;
        class?: string;
        left?: Snippet;
        right?: Snippet;
        children?: Snippet;
    }

    let {
        title,
        subtitle,
        icon,
        onBack,
        class: className = "",
        left,
        right,
        children,
    }: Props = $props();
</script>

<div class="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-[var(--glass-border)] shrink-0 bg-[var(--bg-main)] w-full {className}">
    <div class="flex items-center gap-3 min-w-0">
        {#if onBack}
            <Button variant="ghost" size="sm" onclick={onBack} title={t('toolbar.back')}>
                <DynamicIcon name="m-arrow-left" size={16} />
            </Button>
        {/if}

        {#if left}
            {@render left()}
        {:else if title || icon}
            <div class="flex items-center gap-2.5 min-w-0">
                {#if icon}
                    <div class="p-1.5 rounded-md bg-[var(--bg-card)] text-[var(--accent)] shrink-0">
                        <DynamicIcon name={icon} size={18} />
                    </div>
                {/if}
                <div class="flex flex-col min-w-0">
                    {#if title}
                        <span class="text-[calc(13px*var(--text-scale))] font-extrabold text-[var(--text-main)] truncate">{title}</span>
                    {/if}
                    {#if subtitle}
                        <span class="text-[calc(11px*var(--text-scale))] font-bold text-[var(--text-dim)] truncate">{subtitle}</span>
                    {/if}
                </div>
            </div>
        {:else if children}
            {@render children()}
        {/if}
    </div>

    {#if right}
        <div class="flex items-center gap-2 shrink-0 ml-auto">
            {@render right()}
        </div>
    {/if}
</div>
