<script lang="ts">
    import { onMount } from "svelte";
    import { fetchComputerDetails, computerSpec } from "../stores/computer-spec.stores";
    import ComputerSpec from "../components/ComputerSpec.svelte";
    import DeviceGraphic from "../components/DeviceGraphic.svelte";
    import Modal from "$lib/components/atoms/Modal.svelte";
    import { Monitor, X } from "@lucide/svelte";
    import { t } from "$lib/utils/i18n";

    let { collapsed = false }: { collapsed?: boolean } = $props();

    let computerDetails = $derived($computerSpec);
    let isModalOpen = $state(false);

    onMount(() => {
        fetchComputerDetails();
    });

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
    onclick={() => (isModalOpen = true)}
    aria-label={t('computer.viewDetails')}
>
    <div class="mc-icon">
        <Monitor size="22" />
    </div>
    {#if !collapsed}
        <div class="mc-info">
            <span class="mc-name">{computerDetails.computerName}</span>
            <span class="mc-os">{computerDetails.os}</span>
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
                <h2 class="text-xl font-extrabold text-(--text-main) m-0 tracking-tight">
                    {deviceLabel}
                </h2>
            </div>
            <p class="text-[12px] text-(--text-dim) my-1 opacity-70 font-medium">
                {computerDetails.computerName}
            </p>
            {#if computerDetails.username}
                <p class="text-[11px] text-(--text-muted) mt-1 font-medium">
                    {computerDetails.username}
                </p>
            {/if}
        </div>

        <div class="w-full h-px bg-(--glass-border) mb-5"></div>

        <div class="w-full">
            <ComputerSpec />
        </div>

        <div class="w-full mt-5 pt-4 border-t border-(--glass-border) flex justify-between items-center">
            <span class="text-[10px] font-bold text-(--text-muted) uppercase tracking-wider">{t('computer.systemInfo')}</span>
            <button
                class="text-[11px] font-bold text-(--accent) hover:underline transition-all duration-200 flex items-center gap-1 bg-transparent border-none cursor-pointer"
                onclick={() => (isModalOpen = false)}
            >
                {t('computer.close')}
                <X size="12" stroke-width="2.5" />
            </button>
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
        text-align: left;
        transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        color: inherit;
    }

    .my-computer-btn:hover {
        background: var(--bg-app);
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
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
        font-size: 13px;
        font-weight: 700;
        color: var(--text-main);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .mc-os {
        font-size: 11px;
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
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
    }

    .status-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #32d74b;
        box-shadow: 0 0 8px rgba(50, 215, 75, 0.5);
        animation: pulse-dot 2s ease-in-out infinite;
    }

    @keyframes pulse-dot {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.6; transform: scale(0.85); }
    }
</style>
