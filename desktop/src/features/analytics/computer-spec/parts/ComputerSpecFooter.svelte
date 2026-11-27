<script lang="ts">
    import { onMount } from "svelte";
    import { fetchComputerDetails, fetchComputerSummary, computerSpec } from "../stores/computer-spec.stores";
    import ComputerSpec from "./ComputerSpec.svelte";
    import DeviceGraphic from "./DeviceGraphic.svelte";
    import { Modal } from "$lib/components/atoms";
    import { t } from "$lib/utils/i18n";

    let { collapsed = false }: { collapsed?: boolean } = $props();

    let computerDetails = $derived($computerSpec);
    let isModalOpen = $state(false);
    let detailsLoaded = $state(false);
    let detailsLoading = $state(false);

    onMount(() => {
        // Cheap fields only. The full probe (PowerShell on Windows, ~1-2 s)
        // runs when the user actually opens the panel.
        fetchComputerSummary();
    });

    async function openDetails() {
        isModalOpen = true;
        if (detailsLoaded || detailsLoading) return;
        detailsLoading = true;
        try {
            await fetchComputerDetails();
            detailsLoaded = true;
        } finally {
            detailsLoading = false;
        }
    }

    let deviceLabel = $derived(
        computerDetails.deviceType === "laptop" ? t('computer.laptop') : t('computer.desktopPC')
    );

    let specsDecent = $derived(
        computerDetails.cores >= 4 && computerDetails.ramGb >= 4
    );
</script>

<button
    class="my-computer-btn"
    class:collapsed
    onclick={() => openDetails()}
    aria-label={t('computer.viewDetails')}
>
    <div class="mc-icon">
        <DeviceGraphic
            deviceType={computerDetails.deviceType}
            wallpaper={computerDetails.wallpaper}
            specsDecent={specsDecent}
            width={collapsed ? 36 : 40}
            height={collapsed ? 24 : 26}
        />
    </div>
    {#if !collapsed}
        <div class="mc-info">
            <span class="mc-name">{computerDetails.computerName || 'My Computer'}</span>
            <span class="mc-os">{computerDetails.os || 'macOS'}</span>
        </div>
    {/if}
</button>

<Modal bind:open={isModalOpen} onClose={() => (isModalOpen = false)} maxWidth="500px" panelPadding="0" showCloseButton={false}>
    <div class="p-[28px_32px_32px_32px] flex flex-col items-center text-center">
        <div class="mb-4 flex items-center justify-center">
            <div class="device-graphic-wrap">
                <DeviceGraphic deviceType={computerDetails.deviceType} wallpaper={computerDetails.wallpaper} specsDecent={specsDecent} />
            </div>
        </div>

        <div class="mb-5">
            <div class="flex items-center justify-center gap-2 mb-1">
                <div class="status-dot"></div>
                <h2 class="text-[calc(20px*var(--text-scale))] font-extrabold text-(--text-main) m-0 tracking-tight">
                    {deviceLabel}
                </h2>
            </div>
            <p class="text-[calc(12px*var(--text-scale))] text-(--text-dim) my-1 opacity-70 font-medium">
                {computerDetails.computerName}
            </p>
            {#if computerDetails.username}
                <p class="text-[calc(11px*var(--text-scale))] text-(--text-muted) mt-1 font-medium">
                    {computerDetails.username}
                </p>
            {/if}
        </div>

        <div class="w-full h-px bg-(--glass-border) mb-5"></div>

        <div class="w-full">
            <ComputerSpec />
        </div>
    </div>
</Modal>

<style>
    .my-computer-btn {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 14px;
        border-radius: 12px;
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
        cursor: pointer;
        position: relative;
        overflow: hidden;
    }

    .my-computer-btn:hover {
        background: var(--bg-app);
        transform: translateY(-1px);
        box-shadow: var(--shadow-elevation-chip);
    }

    .my-computer-btn.collapsed {
        justify-content: center;
        padding: 10px;
        background: transparent;
        border: none;
        border-radius: 12px;
    }

    .my-computer-btn.collapsed:hover {
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
        transform: none;
        box-shadow: none;
    }

    .mc-icon {
        width: 22px;
        height: 22px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        color: var(--accent);
    }

    .mc-info {
        display: flex;
        flex-direction: column;
        gap: 1px;
        min-width: 0;
        flex: 1;
    }

    .mc-name {
        font-size: calc(13px*var(--text-scale));
        font-weight: 700;
        color: var(--text-main);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .mc-os {
        font-size: calc(11px*var(--text-scale));
        font-weight: 500;
        color: var(--text-dim);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .device-graphic-wrap {
        padding: 8px;
        border-radius: 16px;
        background: transparent;
        border: none;
        transition: all 0.2s ease;
    }

    .device-graphic-wrap:hover {
        transform: scale(1.02);
        box-shadow: var(--shadow-elevation-panel);
    }

    .status-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--color-success);
        box-shadow: 0 0 8px color-mix(in srgb, var(--color-success) 50%, transparent);
        animation: pulse-dot 2s ease-in-out infinite;
    }

    @keyframes pulse-dot {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.6; transform: scale(0.85); }
    }
</style>
