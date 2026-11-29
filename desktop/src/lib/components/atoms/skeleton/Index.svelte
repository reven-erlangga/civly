<script lang="ts">
    interface Props {
        class?: string;
        variant?: "text" | "rect" | "circle";
        width?: string;
        height?: string;
        radius?: string;
    }

    let {
        class: className = "",
        variant = "rect",
        width = "",
        height = "",
        radius = ""
    }: Props = $props();

    let styles = $derived.by(() => {
        let styleStr = "";
        if (width) styleStr += `width: ${width}; `;
        if (height) styleStr += `height: ${height}; `;
        if (radius) styleStr += `border-radius: ${radius}; `;
        return styleStr;
    });

    let variantClasses = $derived.by(() => {
        if (variant === "circle") return "rounded-full";
        if (variant === "text") return "rounded h-3.5 w-full";
        return "rounded";
    });
</script>

<div
    class="skeleton {variantClasses} {className}"
    style={styles}
    aria-hidden="true"
></div>

<style>
    /* One shimmer for every loading state in the app (matches the workspace
       page skeleton so the whole shell feels consistent). */
    .skeleton {
        background: linear-gradient(
            90deg,
            var(--bg-card) 25%,
            var(--glass-border) 50%,
            var(--bg-card) 75%
        );
        background-size: 200% 100%;
        animation: skeleton-shimmer 1.2s ease-in-out infinite;
    }

    @keyframes skeleton-shimmer {
        0% {
            background-position: 200% 0;
        }
        100% {
            background-position: -200% 0;
        }
    }
</style>
