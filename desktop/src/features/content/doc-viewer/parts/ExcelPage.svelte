<script lang="ts">
    import { Toolbar } from "$lib/components/molecules";
import { Search } from "@lucide/svelte";
    import { Button, DynamicIcon } from "$lib/components/atoms";
    import { t } from "$lib/utils/i18n";
    import type { ProjectFile } from "$lib/stores/projects/projects.svelte";
    import { contextMenuState } from "../../../core/context-menu/stores/context-menu.stores.svelte";
    import { highlightState } from "$lib/stores/highlight/highlight.svelte";
    import { documentActionStore, shareDocumentWithFeedback } from "../stores/document-action.stores.svelte";
    import { getColumnLabel, generateDefaultWorkbook } from "../shared/utils/doc-viewer.util";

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

    $effect(() => {
        if (file.type !== 'XLSX') {
            excelSheets = [];
            return;
        }

        excelActiveSheetIndex = 0;
        excelSearchQuery = "";
        let cancelled = false;

        void (async () => {
            try {
                // Lazy: the xlsx parser is only needed for spreadsheet previews.
                const XLSX = await import('xlsx');
                const workbook = file.content
                    ? XLSX.read(file.content, { type: 'base64' })
                    : await generateDefaultWorkbook();
                if (cancelled) return;
                excelSheets = workbook.SheetNames.map(name => ({ name, rows: XLSX.utils.sheet_to_json(workbook.Sheets[name], { header: 1 }) as any[][] }));
            } catch {
                if (!cancelled) excelSheets = [];
            }
        })();

        return () => { cancelled = true; };
    });

    const excelFilteredRows = $derived.by(() => {
        if (!excelSheets.length || !excelSheets[excelActiveSheetIndex]) return [];
        const rows = excelSheets[excelActiveSheetIndex].rows;
        if (!excelSearchQuery) return rows;
        const q = excelSearchQuery.toLowerCase();
        return rows.filter(r => r.some(c => String(c ?? '').toLowerCase().includes(q)));
    });

    function handleCellContextMenu(e: MouseEvent, rowIndex: number, colIndex: number, cellValue: any) {
        e.preventDefault(); e.stopPropagation();
        selectedCell = { rowIndex, colIndex };
        const cellId = `cell-${excelSheets[excelActiveSheetIndex].name}-${rowIndex}-${colIndex}`;
        currentSelectionRange = { paraId: cellId, startOffset: 0, endOffset: 0, text: `Sel ${getColumnLabel(colIndex)}${rowIndex + 1}: ${cellValue || t('docViewer.emptyCell')}` };
        contextMenuState.show(e, null, [
            { label: 'Salin Nilai Sel', icon: 'm-copy', action: () => navigator.clipboard.writeText(cellValue || "") },
            { label: 'Highlight Kuning', icon: '<span style="color:#fbc02d;">&#128156;</span>', action: () => { if (currentSelectionRange) highlightState.addHighlight({ projectId, fileName: file.name, paraId: currentSelectionRange.paraId, startOffset: 0, endOffset: 0, text: currentSelectionRange.text, color: 'yellow' }); clearSelection(); } },
            { label: 'Highlight Hijau', icon: '<span style="color:#388e3c;">&#128154;</span>', action: () => { if (currentSelectionRange) highlightState.addHighlight({ projectId, fileName: file.name, paraId: currentSelectionRange.paraId, startOffset: 0, endOffset: 0, text: currentSelectionRange.text, color: 'green' }); clearSelection(); } },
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
            <div class="flex items-center gap-1.5">
                <Button
                    variant="ghost"
                    size="sm"
                    onclick={() => documentActionStore.downloadFile(file)}
                    title={t('docViewer.downloadDocument')}
                >
                    <DynamicIcon name="m-download" size={14} />
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    onclick={() => documentActionStore.printDocument(file)}
                    title={t('docViewer.printDocument')}
                >
                    <DynamicIcon name="m-print" size={14} />
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    onclick={() => shareDocumentWithFeedback(file)}
                    title={t('docViewer.shareDocument')}
                >
                    <DynamicIcon name="m-share" size={14} />
                </Button>
            </div>

            {#if onBack}
                <div class="w-[1px] h-[18px] bg-(--glass-border) mx-1"></div>
                <Button variant="primary" size="sm" onclick={onBack}>
                    <DynamicIcon name="m-arrow-left" size={14} />
                    <span>{t('common.back')}</span>
                </Button>
            {/if}
        {/snippet}
    </Toolbar>

    {#if excelSheets.length > 0}
        <div class="flex items-center gap-3 px-4 py-2 border-b border-(--glass-border) shrink-0 bg-(--bg-card)">
            <div class="flex items-center gap-1.5 flex-1">
                <Search size={14} />
                <input type="text" placeholder={t('docViewer.searchSpreadsheet')} bind:value={excelSearchQuery} class="flex-1 text-[calc(12px*var(--text-scale))] font-bold px-2 py-1.5 rounded-[6px] bg-transparent border-none outline-none text-(--text-main)" />
            </div>
            <span class="text-[calc(11px*var(--text-scale))] font-bold text-(--text-dim)">{file.name}</span>
        </div>
        <div class="flex gap-0.5 px-3 pt-2 shrink-0 border-b border-(--glass-border)">
            {#each excelSheets as sheet, i}
                <button onclick={() => excelActiveSheetIndex = i} class="px-3 py-1.5 text-[calc(11px*var(--text-scale))] font-extrabold rounded-t-[8px] border border-(--glass-border) border-b-0 cursor-pointer transition-colors" class:bg-(--bg-card)!={excelActiveSheetIndex === i} class:bg-transparent!={excelActiveSheetIndex !== i} class:text-(--accent)!={excelActiveSheetIndex === i} class:text-(--text-dim)!={excelActiveSheetIndex !== i}>{sheet.name}</button>
            {/each}
        </div>
        <div class="flex-1 overflow-auto">
            <table class="w-full border-collapse text-[calc(12px*var(--text-scale))]">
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
        <div class="flex-1 flex items-center justify-center text-(--text-dim) font-bold text-[calc(13px*var(--text-scale))]">{t('docViewer.spreadsheetLoading')}</div>
    {/if}
</div>
