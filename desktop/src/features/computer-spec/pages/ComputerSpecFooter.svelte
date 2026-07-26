<script lang="ts">
    import { onMount } from "svelte";
    import { fetchComputerDetails, computerSpec } from "../stores/computer-spec.store";
    import ComputerSpec from "../components/ComputerSpec.svelte";
    import DeviceGraphic from "../components/DeviceGraphic.svelte";
    import Modal from "$lib/components/atoms/Modal.svelte";

    let { collapsed = false }: { collapsed?: boolean } = $props();

    let computerDetails = $derived($computerSpec);
    let isModalOpen = $state(false);

    onMount(() => {
        fetchComputerDetails();
    });
</script>

<div class="px-3 py-6">
    <button
        class="flex items-center gap-3 p-[10px] rounded-[16px] bg-(--bg-card) cursor-pointer w-full border border-(--glass-border) text-left transition-all duration-200 ease-[cubic-bezier(0.4,0,0.2,1)] hover:bg-(--bg-app) hover:-translate-y-px hover:shadow-[0_4px_12px_rgba(0,0,0,0.1)]"
        onclick={() => (isModalOpen = true)}
        aria-label="View computer details"
    >
        <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
            {#if computerDetails.wallpaper}
                <image href={computerDetails.wallpaper} x="4" y="6" width="16" height="10"
                    preserveAspectRatio="xMidYMid slice" />
            {/if}
            <path d="M20 18c1.1 0 1.99-.9 1.99-2L22 6c0-1.11-.9-2-2-2H4c-1.11 0-2 .89-2 2v10c0 1.1.9 2 2 2H0v2h24v-2h-4zM4 6h16v10H4v-10z" />
        </svg>
        {#if !collapsed}
            <div class="flex flex-col gap-px">
                <span class="text-[13px] font-bold text-(--text-main)">{computerDetails.computerName}</span>
                <span class="text-[11px] text-(--text-dim) font-medium">{computerDetails.os}</span>
            </div>
        {/if}
    </button>
</div>

<Modal bind:open={isModalOpen} onClose={() => (isModalOpen = false)} maxWidth="360px" panelPadding="0" showCloseButton={false}>
    <div class="p-[24px_28px_28px_28px] flex flex-col items-center text-center">
        <div class="mb-5 flex items-center justify-center">
            <DeviceGraphic deviceType={computerDetails.deviceType} wallpaper={computerDetails.wallpaper} />
        </div>
        <div>
            <h2 class="text-xl font-bold text-(--text-main) m-0">
                {computerDetails.deviceType === "laptop" ? "Laptop" : "Desktop PC"}
            </h2>
            <p class="text-[11px] text-(--text-dim) my-1 mb-6 opacity-80">
                {computerDetails.computerName}
            </p>
        </div>
        <ComputerSpec />
    </div>
</Modal>
