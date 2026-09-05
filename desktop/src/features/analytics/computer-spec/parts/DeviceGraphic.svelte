<script lang="ts">
    import { colors } from "$lib/guidelines";

    let {
        deviceType = "desktop",
        wallpaper = null,
        specsDecent = false,
        width = 180,
        height = 108,
    }: {
        deviceType?: string;
        wallpaper?: string | null;
        specsDecent?: boolean;
        width?: number;
        height?: number;
    } = $props();

    const instanceId = Math.random().toString(36).substring(2, 7);
    const clipId = $derived(`clip-${instanceId}`);
    const gradId = $derived(`grad-${instanceId}`);
    const screenFill = $derived(specsDecent ? `url(#${gradId})` : colors.accent);
</script>

{#if deviceType === "laptop"}
    <svg viewBox="0 0 100 60" {width} {height} class="drop-shadow-[0_6px_12px_rgba(0,0,0,0.15)]">
        <defs>
            <clipPath id={clipId}>
                <rect x="15" y="6" width="70" height="42" rx="1" />
            </clipPath>
            {#if !wallpaper && specsDecent}
                <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.3" />
                    <stop offset="100%" stop-color="#5e5ce6" stop-opacity="0.15" />
                </linearGradient>
            {/if}
        </defs>
        {#if wallpaper}
            <image href={wallpaper} x="15" y="6" width="70" height="42"
                preserveAspectRatio="xMidYMid slice" clip-path="url(#{clipId})" />
        {:else}
            <rect x="15" y="6" width="70" height="42" fill={screenFill} rx="1" />
        {/if}
        <rect x="14" y="5" width="72" height="44" rx="3" fill="none"
            stroke="currentColor" stroke-width="2.2"
            style="color: var(--text-main); opacity: 0.85;" />
        <path d="M4 50 L96 50 L91 53 L9 53 Z" fill="currentColor"
            stroke="currentColor" stroke-width="0.8"
            style="color: var(--text-dim); opacity: 0.5;" />
        <rect x="42" y="50" width="16" height="2" fill="currentColor"
            rx="0.5" style="color: var(--text-main); opacity: 0.3;" />
    </svg>
{:else}
    <svg viewBox="0 0 100 70" {width} height={Math.round(width * 0.7)} class="drop-shadow-[0_6px_12px_rgba(0,0,0,0.15)]">
        <defs>
            <clipPath id={clipId}>
                <rect x="10" y="5" width="80" height="48" rx="2" />
            </clipPath>
            {#if !wallpaper && specsDecent}
                <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.3" />
                    <stop offset="100%" stop-color="#5e5ce6" stop-opacity="0.15" />
                </linearGradient>
            {/if}
        </defs>
        {#if wallpaper}
            <image href={wallpaper} x="10" y="5" width="80" height="48"
                preserveAspectRatio="xMidYMid slice" clip-path="url(#{clipId})" />
        {:else}
            <rect x="10" y="5" width="80" height="48" fill={screenFill} rx="2" />
        {/if}
        <rect x="9" y="4" width="82" height="50" rx="4" fill="none"
            stroke="currentColor" stroke-width="2.2"
            style="color: var(--text-main); opacity: 0.85;" />
        <path d="M44 54 L41 66 L59 66 L56 54 Z" fill="currentColor"
            stroke="currentColor" stroke-width="0.8"
            style="color: var(--text-dim); opacity: 0.5;" />
    </svg>
{/if}
