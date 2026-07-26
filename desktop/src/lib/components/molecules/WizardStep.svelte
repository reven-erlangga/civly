<script lang="ts">
    import Button from "$lib/components/atoms/Button.svelte";
    import type { Snippet } from "svelte";

    interface Props {
        steps: string[];
        current: number;
        onnext?: () => void;
        onback?: () => void;
        onsubmit?: () => void;
        isSubmitting?: boolean;
        canNext?: boolean;
        children?: Snippet;
    }

    let {
        steps,
        current,
        onnext,
        onback,
        onsubmit,
        isSubmitting = false,
        canNext = true,
        children,
    }: Props = $props();

    let isLast = $derived(current === steps.length - 1);
    let isFirst = $derived(current === 0);
</script>

<div class="wizard">
    <div class="step-indicator">
        {#each steps as step, i}
            <div class="step-dot-group">
                <div
                    class="step-dot"
                    class:active={i === current}
                    class:completed={i < current}
                >
                    {#if i < current}
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3">
                            <polyline points="20 6 9 17 4 12" />
                        </svg>
                    {:else}
                        {i + 1}
                    {/if}
                </div>
                <span class="step-label" class:active={i === current} class:completed={i < current}>
                    {step}
                </span>
                {#if i < steps.length - 1}
                    <div class="step-connector" class:completed={i < current}></div>
                {/if}
            </div>
        {/each}
    </div>

    <div class="step-content">
        {#if children}
            {@render children()}
        {/if}
    </div>

    <div class="step-actions">
        <div>
            {#if !isFirst}
                <Button variant="ghost" size="md" onclick={onback} disabled={isSubmitting}>
                    Kembali
                </Button>
            {/if}
        </div>
        <div>
            {#if isLast}
                <Button
                    variant="primary"
                    size="md"
                    onclick={onsubmit}
                    disabled={!canNext || isSubmitting}
                >
                    {#if isSubmitting}
                        <span class="flex items-center gap-2">
                            <span class="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin"></span>
                            Menyimpan...
                        </span>
                    {:else}
                        Simpan Data
                    {/if}
                </Button>
            {:else}
                <Button
                    variant="primary"
                    size="md"
                    onclick={onnext}
                    disabled={!canNext}
                >
                    Lanjut
                </Button>
            {/if}
        </div>
    </div>
</div>

<style>
    .wizard {
        display: flex;
        flex-direction: column;
        gap: 24px;
    }

    .step-indicator {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0;
        padding: 16px 0;
    }

    .step-dot-group {
        display: flex;
        align-items: center;
        gap: 8px;
    }

    .step-dot {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 13px;
        font-weight: 800;
        background: var(--bg-card);
        border: 2px solid var(--glass-border);
        color: var(--text-dim);
        transition: all 0.2s;
        flex-shrink: 0;
    }

    .step-dot.active {
        background: var(--accent);
        border-color: var(--accent);
        color: #fff;
        box-shadow: 0 0 0 4px var(--accent-dim);
    }

    .step-dot.completed {
        background: var(--accent);
        border-color: var(--accent);
        color: #fff;
    }

    .step-label {
        font-size: 12px;
        font-weight: 600;
        color: var(--text-dim);
        white-space: nowrap;
        transition: color 0.2s;
    }

    .step-label.active {
        color: var(--accent);
        font-weight: 700;
    }

    .step-label.completed {
        color: var(--text-main);
    }

    .step-connector {
        width: 48px;
        height: 2px;
        background: var(--glass-border);
        border-radius: 1px;
        margin: 0 4px;
        transition: background 0.2s;
    }

    .step-connector.completed {
        background: var(--accent);
    }

    .step-content {
        min-height: 200px;
    }

    .step-actions {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding-top: 16px;
        border-top: 1px solid var(--glass-border);
    }
</style>
