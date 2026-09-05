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
    class="animate-pulse bg-[var(--glass-border)] {variantClasses} {className}"
    style={styles}
></div>
