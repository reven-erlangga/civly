<script lang="ts">
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import { t } from "$lib/utils/i18n";

    interface Props {
        item?: any;
    }

    let { item = null }: Props = $props();

    function getStatusStyle(status: string) {
        const s = status ? status.toLowerCase() : "";
        if (s === "active" || s === "completed") return "color: #32d74b; background: rgba(50, 215, 75, 0.1);";
        if (s === "maintenance" || s === "draft") return "color: #ff9f0a; background: rgba(255, 159, 10, 0.1);";
        return "color: #ef4444; background: rgba(239, 68, 68, 0.1);";
    }
</script>

{#if item}
    <div class="flex flex-col gap-8 w-full">
        <!-- Identity Card -->
        <div class="flex flex-col gap-4">
            <span class="text-[10px] font-extrabold text-(--text-dim) uppercase tracking-wider">{t('properties.identity')}</span>
            <div class="flex items-center gap-4 p-4 bg-(--bg-card) border border-(--glass-border) rounded-[12px]">
                <div class="w-11 h-11 bg-(--accent-dim) rounded-[12px] flex items-center justify-center shrink-0">
                    <DynamicIcon name="m-project" size={20} />
                </div>
                <div class="flex flex-col gap-0.5 min-w-0">
                    <span class="text-[14px] font-bold text-(--text-main) truncate">{item.name}</span>
                    <span class="text-[11px] font-mono text-(--accent)">{item.id}</span>
                </div>
            </div>
        </div>

        <div class="h-[1px] bg-(--glass-border)"></div>

        <!-- Details Grid -->
        <div class="flex flex-col gap-4">
            <span class="text-[10px] font-extrabold text-(--text-dim) uppercase tracking-wider">{t('properties.detailInfo')}</span>
            <div class="flex flex-col gap-3">
                {#if item.description}
                    <div class="flex flex-col items-start gap-1">
                        <span class="text-[12px] text-(--text-dim)">{t('properties.description')}</span>
                        <span class="text-[12px] font-semibold text-(--text-main) text-justify break-all leading-normal opacity-90">{item.description}</span>
                    </div>
                {/if}
                {#if item.user || item.officer?.name || item.manager?.name}
                    <div class="flex justify-between items-baseline">
                        <span class="text-[12px] text-(--text-dim)">{t('properties.personInCharge')}</span>
                        <span class="text-[12px] font-semibold text-(--text-main)">{item.user || item.officer?.name || item.manager?.name || 'None'}</span>
                    </div>
                {/if}
                {#if item.status}
                    <div class="flex justify-between items-baseline">
                        <span class="text-[12px] text-(--text-dim)">{t('properties.status')}</span>
                        <span class="font-extrabold uppercase text-[10px] px-2 py-0.5 rounded-[20px]" style={getStatusStyle(item.status)}>{item.status}</span>
                    </div>
                {/if}
                {#if item.priority}
                    <div class="flex justify-between items-baseline">
                        <span class="text-[12px] text-(--text-dim)">{t('properties.priority')}</span>
                        <span class="text-[12px] font-semibold text-(--text-main)">{item.priority}</span>
                    </div>
                {/if}
                {#if item.budget || item.value}
                    <div class="flex justify-between items-baseline">
                        <span class="text-[12px] text-(--text-dim)">{t('properties.budget')}</span>
                        <span class="text-[12px] font-semibold text-(--text-main)">{item.budget || item.value}</span>
                    </div>
                {/if}
                {#if item.deadline || item.dueDate}
                    <div class="flex justify-between items-baseline">
                        <span class="text-[12px] text-(--text-dim)">{t('properties.deadline')}</span>
                        <span class="text-[12px] font-semibold text-(--text-main)">{item.deadline || item.dueDate}</span>
                    </div>
                {/if}
            </div>
        </div>

        <div class="h-[1px] bg-(--glass-border)"></div>

        <!-- Lifecycle Actions -->
        <div class="flex flex-col gap-4">
            <span class="text-[10px] font-extrabold text-(--text-dim) uppercase tracking-wider">{t('properties.actions')}</span>
            <div class="flex flex-col gap-2">
                <button class="w-full flex items-center gap-2.5 p-3 bg-(--accent) border border-(--accent) rounded-[10px] text-[13px] font-semibold text-white text-left transition-all hover:bg-(--accent)/90 hover:-translate-y-[1px] cursor-pointer">
                    <DynamicIcon name="m-pencil" size={14} />
                    Ubah Atribut
                </button>
                <button class="w-full flex items-center gap-2.5 p-3 bg-(--bg-card) border border-(--glass-border) rounded-[10px] text-[13px] font-semibold text-(--text-main) text-left transition-all hover:bg-black/5 hover:-translate-y-[1px] cursor-pointer">
                    <DynamicIcon name="m-chart" size={14} />
                    Lihat Audit Log
                </button>
                <button class="w-full flex items-center gap-2.5 p-3 bg-(--bg-card) border border-red-500/20 rounded-[10px] text-[13px] font-semibold text-red-500 text-left transition-all hover:bg-red-500/5 hover:-translate-y-[1px] cursor-pointer">
                    <DynamicIcon name="m-trash" size={14} />
                    Hapus / Decommission
                </button>
            </div>
        </div>
    </div>
{:else}
    <div class="h-full flex flex-col items-center justify-center gap-5 text-(--text-dim) text-center p-10">
        <DynamicIcon name="m-info" size={48} />
        <p class="text-[13px] leading-relaxed">Pilih item atau proyek untuk melihat propertinya.</p>
    </div>
{/if}
