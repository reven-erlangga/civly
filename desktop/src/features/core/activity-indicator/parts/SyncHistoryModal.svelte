<script lang="ts">
    import { invoke } from "@tauri-apps/api/core";
    import { Button, Modal, Skeleton } from "$lib/components/atoms";
    import { onMount } from "svelte";
    import { colors } from "$lib/guidelines";

    interface SyncHistoryItem {
        id: number;
        entity_type: string;
        action: string;
        payload: string;
        status: string;
        error_message: string | null;
        created_at: string;
    }

    interface SyncHistoryResponse {
        items: SyncHistoryItem[];
        total: number;
    }

    let {
        show = $bindable(false),
        onClose = () => {},
    }: {
        show?: boolean;
        onClose?: () => void;
    } = $props();

    let items = $state<SyncHistoryItem[]>([]);
    let total = $state(0);
    let currentPage = $state(1);
    const limit = 7;
    let loading = $state(false);

    const totalPages = $derived(Math.ceil(total / limit) || 1);

    async function loadHistory(page: number) {
        loading = true;
        try {
            const res = await invoke<SyncHistoryResponse>("list_sync_history", {
                page,
                limit
            });
            items = res.items;
            total = res.total;
            currentPage = page;
        } catch (e) {
            console.error("Failed to load sync history:", e);
        } finally {
            loading = false;
        }
    }

    $effect(() => {
        if (show) {
            loadHistory(1);
        }
    });

    function getStatusColor(status: string) {
        if (status === "success") return colors.success;
        if (status === "failed") return colors.danger;
        return colors.warning; // pending
    }

    function formatTime(isoStr: string) {
        try {
            // Local DB returns UTC time or simple date string, format it nicely
            const date = new Date(isoStr.replace(' ', 'T') + 'Z');
            return date.toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit' }) + ' ' + date.toLocaleDateString("id-ID", { day: '2-digit', month: 'short' });
        } catch {
            return isoStr;
        }
    }
</script>

<Modal
    bind:open={show}
    title="Riwayat Sinkronisasi (Sync History)"
    subtitle="Log sinkronisasi offline-first ke backend server"
    {onClose}
    maxWidth="720px"
    panelPadding="20px"
>
    {#snippet children()}
        <div class="flex flex-col gap-4 min-h-[420px]">
            <div class="table-container flex-1 min-h-0 overflow-y-auto border border-(--glass-border) rounded-[12px] bg-(--bg-card)/50">
                <table class="w-full text-left text-[calc(12px*var(--text-scale))] border-collapse">
                    <thead>
                        <tr class="bg-(--bg-card) border-b border-(--glass-border) text-(--text-dim) font-extrabold uppercase tracking-wider">
                            <th class="p-3">Waktu</th>
                            <th class="p-3">Entitas</th>
                            <th class="p-3">Aksi</th>
                            <th class="p-3">Status</th>
                            <th class="p-3">Info / Error</th>
                        </tr>
                    </thead>
                    <tbody>
                        {#if loading}
                            {#each Array(5) as _}
                                <tr aria-busy="true">
                                    <td class="p-3"><Skeleton variant="text" class="w-24" /></td>
                                    <td class="p-3"><Skeleton variant="text" class="w-32" /></td>
                                    <td class="p-3"><Skeleton variant="text" class="w-20" /></td>
                                    <td class="p-3"><Skeleton variant="text" class="w-20" /></td>
                                    <td class="p-3"><Skeleton variant="text" class="w-40" /></td>
                                </tr>
                            {/each}
                        {:else if items.length === 0}
                            <tr>
                                <td colspan="5" class="p-8 text-center text-(--text-dim) font-bold">Belum ada riwayat sinkronisasi.</td>
                            </tr>
                        {:else}
                            {#each items as item (item.id)}
                                <tr class="border-b border-(--glass-border) last:border-0 hover:bg-white/5 transition-colors">
                                    <td class="p-3 font-semibold text-(--text-muted)">{formatTime(item.created_at)}</td>
                                    <td class="p-3 font-extrabold text-(--text-main) capitalize">{item.entity_type.replace('_', ' ')}</td>
                                    <td class="p-3"><span class="px-2 py-0.5 rounded-[5px] bg-(--accent)/10 text-(--accent) font-bold uppercase text-[calc(10px*var(--text-scale))]">{item.action}</span></td>
                                    <td class="p-3">
                                        <span class="px-2 py-0.5 rounded-[5px] text-[calc(10px*var(--text-scale))] font-extrabold uppercase" style="background: {getStatusColor(item.status)}15; color: {getStatusColor(item.status)}">
                                            {item.status}
                                        </span>
                                    </td>
                                    <td class="p-3 text-(--text-dim) max-w-[200px] truncate" title={item.error_message || item.payload}>
                                        {item.error_message || item.payload}
                                    </td>
                                </tr>
                            {/each}
                        {/if}
                    </tbody>
                </table>
            </div>

            <!-- Pagination -->
            <div class="flex items-center justify-between shrink-0 pt-2 border-t border-(--glass-border)">
                <span class="text-[calc(12px*var(--text-scale))] font-bold text-(--text-dim)">Total: {total} entri</span>
                <div class="flex items-center gap-2">
                    <Button
                        variant="secondary"
                        size="sm"
                        disabled={currentPage <= 1 || loading}
                        onclick={() => loadHistory(currentPage - 1)}
                    >
                        Sebelumnya
                    </Button>
                    <span class="text-[calc(12px*var(--text-scale))] font-extrabold text-(--text-main)">Halaman {currentPage} / {totalPages}</span>
                    <Button
                        variant="secondary"
                        size="sm"
                        disabled={currentPage >= totalPages || loading}
                        onclick={() => loadHistory(currentPage + 1)}
                    >
                        Berikutnya
                    </Button>
                </div>
            </div>
        </div>
    {/snippet}
</Modal>

<style>
    th {
        font-size: calc(10px*var(--text-scale));
    }
    td {
        vertical-align: middle;
    }
</style>
