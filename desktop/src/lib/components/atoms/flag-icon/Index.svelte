<script lang="ts">
    /**
     * Small inline flag icons.
     *
     * Windows has no country-flag emoji glyphs (regional-indicator pairs render
     * as "ID"/"GB" letters), so language buttons use real SVG flags instead.
     */
    let { code, label = "" }: { code: "id" | "en"; label?: string } = $props();

    // "en" is displayed with the UK flag (the app's English copy is en-GB style).
    const variant = $derived(code === "id" ? "id" : "gb");
</script>

{#if variant === "id"}
    <svg viewBox="0 0 30 20" role="img" aria-label={label || "Indonesia"} preserveAspectRatio="none">
        <rect width="30" height="10" fill="#e11d2e" />
        <rect y="10" width="30" height="10" fill="#ffffff" />
    </svg>
{:else}
    <svg viewBox="0 0 60 30" role="img" aria-label={label || "United Kingdom"} preserveAspectRatio="none">
        <defs>
            <clipPath id="flag-gb-clip">
                <path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" />
            </clipPath>
        </defs>
        <rect width="60" height="30" fill="#012169" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#ffffff" stroke-width="6" />
        <path d="M0,0 L60,30 M60,0 L0,30" clip-path="url(#flag-gb-clip)" stroke="#c8102e" stroke-width="4" />
        <path d="M30,0 v30 M0,15 h60" stroke="#ffffff" stroke-width="10" />
        <path d="M30,0 v30 M0,15 h60" stroke="#c8102e" stroke-width="6" />
    </svg>
{/if}

<style>
    svg {
        display: block;
        width: 22px;
        height: 15px;
        border-radius: 2px;
        box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.08);
        flex-shrink: 0;
    }
</style>
