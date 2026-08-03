<script lang="ts">
    import { onMount } from "svelte";
    import { fade } from "svelte/transition";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import Alert from "$lib/components/atoms/Alert.svelte";
    import Modal from "$lib/components/atoms/Modal.svelte";
    import BannerManagementModal from "./BannerManagementModal.svelte";
    import { createBannerManagementStore } from "../stores/banner-management.stores";
    import { FormStatus } from "@shared/type/response.type";

    const store = createBannerManagementStore();
    const { filteredBanners, isLoading, searchQuery, statusFilter, message, status, showConfirmDelete } = store;

    let autoDismissTimer: ReturnType<typeof setTimeout> | undefined;

    onMount(() => {
        store.loadBanners();
    });

    $effect(() => {
        if ($message) {
            clearTimeout(autoDismissTimer);
            autoDismissTimer = setTimeout(() => store.dismissAlert(), 5000);
        }
        return () => clearTimeout(autoDismissTimer);
    });

    function handleSearchInput(e: Event) {
        store.setSearchQuery((e.target as HTMLInputElement).value);
    }

    function formatDate(dateStr: string | null): string {
        if (!dateStr) return "-";
        const d = new Date(dateStr);
        if (Number.isNaN(d.getTime())) return "-";
        return d.toLocaleDateString("id-ID", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    }

    function statusBadge(isActive: boolean) {
        return isActive
            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
            : "bg-gray-500/10 text-gray-500 border border-gray-500/20";
    }
</script>

<div class="flex flex-col h-full w-full p-6 animate-up overflow-auto">
    <!-- Header Section -->
    <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-[var(--glass-border)] shrink-0">
        <div class="flex items-center gap-3">
            <div class="p-2.5 rounded-2xl bg-[var(--accent-dim)] text-[var(--accent)] shadow-sm">
                <DynamicIcon name="m-bell" size={24} />
            </div>
            <div>
                <h1 class="text-2xl font-black text-[var(--text-main)] tracking-tight m-0">Manajemen Banner</h1>
                <p class="text-xs text-[var(--text-dim)] font-medium m-0 mt-0.5">Kelola pengumuman yang tampil di perangkat.</p>
            </div>
        </div>

        <div class="flex items-center gap-3 w-full sm:w-auto">
            <div class="relative flex-1 sm:w-64">
                <input
                    type="text"
                    placeholder="Cari banner..."
                    value={$searchQuery}
                    oninput={handleSearchInput}
                    class="w-full h-10 pl-9 pr-3.5 text-xs font-semibold rounded-xl bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] placeholder:text-[var(--text-dim)] placeholder:opacity-60"
                />
                <div class="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-dim)] pointer-events-none">
                    <DynamicIcon name="m-search" size={15} />
                </div>
            </div>

            <Button
                variant="primary"
                size="md"
                onclick={() => store.openModal()}
                class="h-10 px-4 rounded-xl font-bold text-xs flex items-center gap-2 shrink-0 shadow-[0_4px_12px_rgba(10,132,255,0.2)] hover:opacity-90 hover:-translate-y-[1px] transition-all"
            >
                <DynamicIcon name="plus" size={16} />
                + Tambah Banner
            </Button>
        </div>
    </div>

    <!-- Status Filter -->
    <div class="flex gap-1.5 mt-4 shrink-0">
        {#each [
            { value: "all", label: "Semua" },
            { value: "active", label: "Aktif" },
            { value: "inactive", label: "Nonaktif" },
        ] as opt}
            <button
                type="button"
                onclick={() => store.setStatusFilter(opt.value as "all" | "active" | "inactive")}
                class="px-3.5 py-1.5 rounded-lg text-[11px] font-extrabold border transition-all cursor-pointer
                    {($statusFilter === opt.value)
                        ? 'bg-[var(--accent)] text-white border-transparent'
                        : 'bg-[var(--bg-card)] text-[var(--text-dim)] border-[var(--glass-border)] hover:text-[var(--accent)]'}"
            >
                {opt.label}
            </button>
        {/each}
    </div>

    {#if $message && $status === FormStatus.error}
        <div class="mt-4">
            <Alert type="error" message={$message} visible={true} onclose={() => store.dismissAlert()} />
        </div>
    {/if}

    <!-- Content Area -->
    <div class="flex-1 w-full mt-5">
        {#if $isLoading}
            <div class="flex flex-col items-center justify-center h-64 text-[var(--text-dim)] gap-3">
                <div class="w-8 h-8 rounded-xl bg-[var(--accent-dim)] text-[var(--accent)] flex items-center justify-center animate-spin">
                    <DynamicIcon name="m-spin" size={20} />
                </div>
                <span class="text-xs font-semibold">Memuat data...</span>
            </div>
        {:else if $filteredBanners.length === 0}
            <div class="flex flex-col items-center justify-center h-72 p-8 rounded-2xl border border-dashed border-[var(--glass-border)] bg-[var(--bg-card)]/20 text-center gap-3" in:fade>
                <div class="p-3.5 rounded-full bg-[var(--accent-dim)] text-[var(--accent)] mb-1">
                    <DynamicIcon name="m-bell" size={28} />
                </div>
                <h3 class="text-base font-extrabold text-[var(--text-main)] m-0">Belum ada banner</h3>
                <p class="text-xs text-[var(--text-dim)] max-w-sm m-0">
                    {$searchQuery ? "Tidak ada hasil pencarian." : "Buat banner pertama untuk menampilkan pengumuman."}
                </p>
                {#if !$searchQuery}
                    <Button variant="primary" size="sm" onclick={() => store.openModal()} class="mt-2 rounded-xl">
                        + Tambah Banner Pertama
                    </Button>
                {/if}
            </div>
        {:else}
            <div class="w-full rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-card)]/50 backdrop-blur-md overflow-hidden shadow-sm" in:fade>
                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse">
                        <thead>
                            <tr class="border-b border-[var(--glass-border)] bg-[var(--bg-card)]/80 text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-dim)] select-none">
                                <th class="py-3.5 px-4">Judul</th>
                                <th class="py-3.5 px-4">Status</th>
                                <th class="py-3.5 px-4">Mulai</th>
                                <th class="py-3.5 px-4">Selesai</th>
                                <th class="py-3.5 px-4">Dibuat</th>
                                <th class="py-3.5 px-4 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-[var(--glass-border)] text-xs">
                            {#each $filteredBanners as banner (banner.id)}
                                <tr class="hover:bg-[var(--accent-dim)]/20 transition-colors group">
                                    <td class="py-3.5 px-4 font-bold text-[var(--text-main)]">
                                        <div class="flex items-center gap-2.5">
                                            <div class="w-8 h-8 rounded-lg bg-[var(--accent-dim)] text-[var(--accent)] flex items-center justify-center shrink-0">
                                                <DynamicIcon name="m-bell" size={14} />
                                            </div>
                                            <div class="min-w-0">
                                                <span class="block font-extrabold group-hover:text-[var(--accent)] transition-colors truncate max-w-[220px]">{banner.title}</span>
                                                <span class="block text-[10px] text-[var(--text-dim)] truncate max-w-[220px]">{banner.content}</span>
                                            </div>
                                        </div>
                                    </td>

                                    <td class="py-3.5 px-4">
                                        <span class={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold ${statusBadge(banner.isActive)}`}>
                                            {banner.isActive ? "Aktif" : "Nonaktif"}
                                        </span>
                                    </td>

                                    <td class="py-3.5 px-4 text-[var(--text-dim)] font-semibold">
                                        {formatDate(banner.startAt)}
                                    </td>

                                    <td class="py-3.5 px-4 text-[var(--text-dim)] font-semibold">
                                        {formatDate(banner.endAt)}
                                    </td>

                                    <td class="py-3.5 px-4 text-[var(--text-dim)] font-semibold">
                                        {formatDate(banner.createdAt)}
                                    </td>

                                    <td class="py-3.5 px-4 text-right" onclick={(e) => e.stopPropagation()}>
                                        <div class="flex items-center justify-end gap-1.5">
                                            <button
                                                type="button"
                                                onclick={() => store.toggleActive(banner.id, !banner.isActive)}
                                                class="p-1.5 rounded-lg bg-[var(--bg-card)] hover:bg-[var(--accent-dim)] text-[var(--text-dim)] hover:text-[var(--accent)] border border-[var(--glass-border)] transition-all cursor-pointer"
                                                title={banner.isActive ? "Nonaktifkan" : "Aktifkan"}
                                            >
                                                <DynamicIcon name={banner.isActive ? "m-pause" : "m-play"} size={14} />
                                            </button>
                                            <button
                                                type="button"
                                                onclick={() => store.openModal(banner)}
                                                class="p-1.5 rounded-lg bg-[var(--bg-card)] hover:bg-[var(--accent-dim)] text-[var(--text-dim)] hover:text-[var(--accent)] border border-[var(--glass-border)] transition-all cursor-pointer"
                                                title="Edit"
                                            >
                                                <DynamicIcon name="m-edit" size={14} />
                                            </button>
                                            <button
                                                type="button"
                                                onclick={() => store.openConfirmDelete(banner)}
                                                class="p-1.5 rounded-lg bg-[var(--bg-card)] hover:bg-[#ff3b30]/10 text-[var(--text-dim)] hover:text-[#ff3b30] border border-[var(--glass-border)] transition-all cursor-pointer"
                                                title="Hapus"
                                            >
                                                <DynamicIcon name="m-trash" size={14} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            {/each}
                        </tbody>
                    </table>
                </div>
            </div>
        {/if}
    </div>

    <BannerManagementModal />

    <!-- Delete Confirm Modal -->
    <Modal
        open={$showConfirmDelete}
        title="Hapus Banner"
        subtitle="Tindakan ini tidak dapat dibatalkan."
        onClose={() => store.closeConfirmDelete()}
        maxWidth="420px"
    >
        {#snippet children()}
            <div class="flex flex-col gap-4 text-left">
                <p class="text-sm text-[var(--text-dim)] m-0">
                    Yakin ingin menghapus banner{" "}
                    <span class="font-bold text-[var(--text-main)]">"{$store.selectedBanner?.title}"</span>?
                </p>
                <div class="flex items-center justify-end gap-3 pt-3 border-t border-[var(--glass-border)]">
                    <Button variant="ghost" size="md" onclick={() => store.closeConfirmDelete()}>
                        Batal
                    </Button>
                    <Button
                        variant="primary"
                        size="md"
                        onclick={() => {
                            const sel = $store.selectedBanner;
                            if (sel) {
                                store.removeBanner(sel.id);
                            }
                        }}
                        class="!bg-[#ff3b30] !border-[#ff3b30]"
                    >
                        Hapus
                    </Button>
                </div>
            </div>
        {/snippet}
    </Modal>
</div>
