<script lang="ts">
    import Toolbar from "$lib/components/molecules/Toolbar.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import type { ProjectFile } from "$lib/stores/projects.svelte";

    let {
        file,
        onBack,
    }: {
        file: ProjectFile;
        onBack?: () => void;
    } = $props();

    const mockContent = `DOKUMEN SPK PEKERJAAN STRUKTUR JEMBATAN
Nomor Kontrak: SPK-3029/BINAMARGA/2026

BAB I. KETENTUAN UMUM KONTRAK
Surat Perjanjian Kerja (SPK) ini mengatur pelaksanaan pengadaan konstruksi fisik Jembatan Beton Prategang Way Sekampung sepanjang 120 meter.

BAB II. JADWAL PELAKSANAAN
Pekerjaan wajib diselesaikan dalam jangka waktu 180 (seratus delapan puluh) hari kalender sejak SPMK diterbitkan.

BAB III. MUTU BAHAN & METODE KERJA
Seluruh penyediaan beton menggunakan Ready Mix kelas mutu tinggi K-350 dari Batching Plant yang terverifikasi.`;

    let textContent = $derived(file.content || file.ocrText || mockContent);
</script>

<div class="flex-1 flex flex-col min-h-0 w-full h-full">
    <!-- Preview Header Toolbar -->
    <Toolbar title={file.name} subtitle={`${file.size || ''} • Diunggah ${file.uploadedAt || ''}`} icon="m-file-txt">
        {#snippet right()}
            {#if onBack}
                <Button variant="secondary" size="sm" onclick={onBack}>
                    <DynamicIcon name="m-arrow-left" size={14} />
                    <span>Kembali ke Detail Proyek</span>
                </Button>
            {/if}
        {/snippet}
    </Toolbar>

    <div class="flex-1 flex flex-col p-6 overflow-y-auto bg-(--bg-main) min-h-0 w-full">
        <div class="max-w-[800px] w-full mx-auto p-6 rounded-[16px] bg-(--bg-card) border border-(--glass-border) shadow-sm">
            <pre class="font-mono text-[13px] text-(--text-main) whitespace-pre-wrap leading-relaxed m-0 select-text">{textContent}</pre>
        </div>
    </div>
</div>
