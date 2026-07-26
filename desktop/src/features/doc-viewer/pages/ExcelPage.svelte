<script lang="ts">
    import * as XLSX from 'xlsx';
    import Toolbar from "$lib/components/molecules/Toolbar.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import type { ProjectFile } from "$lib/stores/projects.svelte";
    import { contextMenuState } from "../../context-menu/stores/context-menu.store.svelte";
    import { highlightStore } from "$lib/stores/highlightStore.svelte";

    let {
        file,
        projectId = "",
        highlights = [] as any[],
        onBack,
    }: {
        file: ProjectFile;
        projectId?: string;
        highlights?: any[];
        onBack?: () => void;
    } = $props();

    let excelSheets = $state<Array<{ name: string; rows: any[][] }>>([]);
    let excelActiveSheetIndex = $state(0);
    let excelSearchQuery = $state("");
    let selectedCell = $state<{ rowIndex: number; colIndex: number } | null>(null);
    let currentSelectionRange = $state<{ paraId: string; startOffset: number; endOffset: number; text: string } | null>(null);

    function getColumnLabel(index: number): string {
        let label = "", temp = index;
        while (temp >= 0) { label = String.fromCharCode((temp % 26) + 65) + label; temp = Math.floor(temp / 26) - 1; }
        return label;
    }

    function generateDefaultWorkbook(): XLSX.WorkBook {
        const wb = XLSX.utils.book_new();
        const rabData = [["No","Uraian Pekerjaan","Satuan","Volume","Harga Satuan (Rp)","Jumlah Total (Rp)"],[1,"Pekerjaan Persiapan & Mobilisasi","Ls",1,150000000,150000000],[2,"Galian Tanah Keras","M3",1240,45000,55800000],[3,"Beton Mutu Tinggi K-350","M3",850,1450000,1232500000],[4,"Baja Tulangan U-40","Kg",45000,14800,666000000],["","Sub Total","","","",2104300000]];
        const ws1 = XLSX.utils.aoa_to_sheet(rabData); XLSX.utils.book_append_sheet(wb, ws1, "RAB Utama");
        const hargaData = [["No","Bahan/Upah","Satuan","Harga Dasar (Rp)","Keterangan"],[1,"Semen Portland","Zak",72000,"SNI"],[2,"Pasir Beton","M3",280000,"Lokal"],[3,"Batu Pecah 2/3","M3",310000,"Penyedia A"],[4,"Baja Tulangan","Kg",13500,"Pabrikan"],[5,"Pekerja","Org/Hari",120000,"Uang Harian"],[6,"Tukang Besi","Org/Hari",150000,"Sertifikasi"]];
        const ws2 = XLSX.utils.aoa_to_sheet(hargaData); XLSX.utils.book_append_sheet(wb, ws2, "Harga Satuan");
        return wb;
    }

    $effect(() => {
        if (file.type === 'XLSX') {
            excelActiveSheetIndex = 0; excelSearchQuery = "";
            try {
                const workbook = file.content ? XLSX.read(file.content, { type: 'base64' }) : generateDefaultWorkbook();
                excelSheets = workbook.SheetNames.map(name => ({ name, rows: XLSX.utils.sheet_to_json(workbook.Sheets[name], { header: 1 }) as any[][] }));
            } catch { excelSheets = []; }
        } else excelSheets = [];
    });

    const excelFilteredRows = $derived.by(() => {
        if (!excelSheets.length || !excelSheets[excelActiveSheetIndex]) return [];
        const rows = excelSheets[excelActiveSheetIndex].rows;
        if (!excelSearchQuery) return rows;
        const q = excelSearchQuery.toLowerCase();
        return rows.filter(r => r.some(c => String(c ?? '').toLowerCase().includes(q)));
    });

    function getCellHighlight(rowIndex: number, colIndex: number) {
        if (!excelSheets.length || !excelSheets[excelActiveSheetIndex]) return null;
        const cellId = `cell-${excelSheets[excelActiveSheetIndex].name}-${rowIndex}-${colIndex}`;
        return highlights.find(h => h.paraId === cellId);
    }

    function handleCellContextMenu(e: MouseEvent, rowIndex: number, colIndex: number, cellValue: any) {
        e.preventDefault(); e.stopPropagation();
        selectedCell = { rowIndex, colIndex };
        const cellId = `cell-${excelSheets[excelActiveSheetIndex].name}-${rowIndex}-${colIndex}`;
        currentSelectionRange = { paraId: cellId, startOffset: 0, endOffset: 0, text: `Sel ${getColumnLabel(colIndex)}${rowIndex + 1}: ${cellValue || '(Kosong)'}` };
        contextMenuState.show(e, null, [
            { label: 'Salin Nilai Sel', icon: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>', action: () => navigator.clipboard.writeText(cellValue || "") },
            { label: 'Highlight Kuning', icon: '<span style="color:#fbc02d;">&#128156;</span>', action: () => { if (currentSelectionRange) highlightStore.addHighlight({ projectId, fileName: file.name, paraId: currentSelectionRange.paraId, startOffset: 0, endOffset: 0, text: currentSelectionRange.text, color: 'yellow' }); clearSelection(); } },
            { label: 'Highlight Hijau', icon: '<span style="color:#388e3c;">&#128154;</span>', action: () => { if (currentSelectionRange) highlightStore.addHighlight({ projectId, fileName: file.name, paraId: currentSelectionRange.paraId, startOffset: 0, endOffset: 0, text: currentSelectionRange.text, color: 'green' }); clearSelection(); } },
        ]);
    }

    function clearSelection() {
        currentSelectionRange = null; window.getSelection()?.removeAllRanges();
    }
</script>

<div class="flex-1 flex flex-col min-h-0 w-full h-full">
    <!-- Preview Header Toolbar -->
    <Toolbar title={file.name} subtitle={`${file.size || ''} • Diunggah ${file.uploadedAt || ''}`} icon="m-file-excel">
        {#snippet right()}
            {#if onBack}
                <Button variant="secondary" size="sm" onclick={onBack}>
                    <DynamicIcon name="m-arrow-left" size={14} />
                    <span>Kembali ke Detail Proyek</span>
                </Button>
            {/if}
        {/snippet}
    </Toolbar>

    {#if excelSheets.length > 0}
        <div class="flex items-center gap-3 px-4 py-2 border-b border-(--glass-border) shrink-0 bg-(--bg-card)">
            <div class="flex items-center gap-1.5 flex-1">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                <input type="text" placeholder="Cari data di sheet ini..." bind:value={excelSearchQuery} class="flex-1 text-[12px] font-bold px-2 py-1.5 rounded-[6px] bg-transparent border-none outline-none text-(--text-main)" />
            </div>
            <span class="text-[11px] font-bold text-(--text-dim)">{file.name}</span>
        </div>
        <div class="flex gap-0.5 px-3 pt-2 shrink-0 border-b border-(--glass-border)">
            {#each excelSheets as sheet, i}
                <button onclick={() => excelActiveSheetIndex = i} class="px-3 py-1.5 text-[11px] font-extrabold rounded-t-[8px] border border-(--glass-border) border-b-0 cursor-pointer transition-colors" class:bg-(--bg-card)!={excelActiveSheetIndex === i} class:bg-transparent!={excelActiveSheetIndex !== i} class:text-(--accent)!={excelActiveSheetIndex === i} class:text-(--text-dim)!={excelActiveSheetIndex !== i}>{sheet.name}</button>
            {/each}
        </div>
        <div class="flex-1 overflow-auto">
            <table class="w-full border-collapse text-[12px]">
                <tbody>
                    {#each excelFilteredRows as row, ri}
                        <tr style="background: {ri === 0 ? 'color-mix(in srgb, var(--accent) 5%, transparent)' : 'transparent'};">
                            {#each row as cell, ci}
                                <td class="px-3 py-1.5 border border-(--glass-border) font-medium whitespace-nowrap" class:font-extrabold!={ri === 0} class:text-(--text-main)!={ri > 0} class:text-(--accent)!={ri === 0} class:text-(--text-dim)!={ri === 0} oncontextmenu={(e) => handleCellContextMenu(e, ri, ci, cell)} onclick={() => selectedCell = {rowIndex: ri, colIndex: ci}}>
                                    {cell ?? ''}
                                </td>
                            {/each}
                        </tr>
                    {/each}
                </tbody>
            </table>
        </div>
    {:else}
        <div class="flex-1 flex items-center justify-center text-(--text-dim) font-bold text-[13px]">Memuat data spreadsheet...</div>
    {/if}
</div>
