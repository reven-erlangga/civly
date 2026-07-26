<script lang="ts">
    import Skeleton from "$lib/components/atoms/Skeleton.svelte";

    interface Props {
        type?: "list" | "tips";
        count?: number;
    }

    let { type = "list", count = 3 }: Props = $props();
</script>

<div class="flex flex-col gap-4 w-full">
    {#if type === "tips"}
        <div class="flex flex-col gap-3">
            <Skeleton height="16px" width="33%" />
            <Skeleton height="12px" width="83%" />
            <Skeleton height="12px" width="100%" />
            <Skeleton height="12px" width="80%" />
            <hr class="border-[var(--glass-border)] my-2" />
            <Skeleton height="16px" width="25%" />
            <Skeleton height="12px" width="75%" />
            <Skeleton height="12px" width="83%" />
        </div>
    {:else}
        {#each Array(count) as _}
            <div class="p-5 bg-[var(--bg-window)] border border-[var(--glass-border)] rounded-[var(--radius-floating)] flex flex-col gap-4">
                <div class="flex justify-between items-center">
                    <Skeleton height="12px" width="80px" />
                    <div class="flex gap-2">
                        <Skeleton height="20px" width="56px" radius="10px" />
                        <Skeleton height="20px" width="64px" radius="10px" />
                    </div>
                </div>
                <div class="flex flex-col gap-2">
                    <Skeleton height="16px" width="33%" />
                    <Skeleton height="12px" width="66%" />
                </div>
                <div class="flex justify-end gap-2 border-t border-[var(--glass-border)] pt-3.5 mt-2">
                    <Skeleton height="32px" width="64px" radius="var(--radius-md)" />
                    <Skeleton height="32px" width="64px" radius="var(--radius-md)" />
                </div>
            </div>
        {/each}
    {/if}
</div>
