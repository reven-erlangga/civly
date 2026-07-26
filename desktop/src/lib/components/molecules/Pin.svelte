<script lang="ts">
    import Card from "$lib/components/atoms/Card.svelte";
    import Button from "$lib/components/atoms/Button.svelte";

    let {
        value = $bindable(""),
        error = "",
        pinLen = 4,
        title = undefined,
        instruction = undefined,
        onDigit = (_d: string) => {},
        onConfirm = () => {},
        onCancel = () => {},
        confirmLabel = "Konfirmasi",
        cancelLabel = "Batal",
    } = $props<{
        value?: string;
        error?: string;
        pinLen?: number;
        title?: string;
        instruction?: string | null;
        onDigit?: (d: string) => void;
        onConfirm?: () => void;
        onCancel?: () => void;
        confirmLabel?: string;
        cancelLabel?: string;
    }>();
</script>

<Card variant="ghost" animations={{ hover: false }}>
    {#snippet children()}
        <div class="flex flex-col items-center gap-5">
            {#if title}
                <span class="text-[16px] font-black text-(--text-main) self-start">{title}</span>
            {/if}
            {#if instruction}
                <p class="text-[12px] font-bold text-(--text-dim) m-0 text-center">{instruction}</p>
            {/if}
            <div class="flex gap-3">
                {#each Array(pinLen) as _, i}
                    <div class="w-[14px] h-[14px] rounded-full border-2 border-(--glass-border)" class:bg-(--accent)!={value[i]} class:border-(--accent)!={value[i]}></div>
                {/each}
            </div>
            {#if error}
                <p class="text-[12px] font-bold text-[#ff3b30] m-0 text-center">{error}</p>
            {/if}
            <div class="grid grid-cols-3 gap-2.5 w-full">
                {#each ["1","2","3","4","5","6","7","8","9"] as d}
                    <Button variant="pin" onclick={() => onDigit(d)}>{d}</Button>
                {/each}
                <div class="col-start-2 w-full">
                    <Button variant="pin" onclick={() => onDigit("0")} class="w-full">0</Button>
                </div>
            </div>
        </div>
    {/snippet}
    {#snippet footer()}
        <div class="flex gap-2">
            <Button variant="secondary" size="lg" onclick={onCancel} class="flex-1">{cancelLabel}</Button>
            <Button variant="primary" size="lg" onclick={onConfirm} class="flex-1">{confirmLabel}</Button>
        </div>
    {/snippet}
</Card>
