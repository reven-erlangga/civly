<script lang="ts">
    let {
        title,
        value,
        icon,
        variant = "default",
    }: {
        title: string;
        value: string | number;
        icon?: string;
        variant?: "default" | "success" | "warning" | "danger";
    } = $props();

    const variantStyles: Record<string, string> = {
        default: "bg-(--bg-card) border-(--glass-border)",
        success: "bg-green-500/5 border-green-500/20",
        warning: "bg-yellow-500/5 border-yellow-500/20",
        danger: "bg-red-500/5 border-red-500/20",
    };
</script>

<div class="rounded-[12px] border p-4 flex flex-col gap-2 {variantStyles[variant] || variantStyles.default}">
    {#if icon}
        <span class="text-[11px] font-extrabold text-(--text-dim) uppercase tracking-wider">{icon}</span>
    {/if}
    <span class="text-[24px] font-extrabold text-(--text-main)">{value}</span>
    <span class="text-[12px] font-semibold text-(--text-dim)">{title}</span>
</div>
