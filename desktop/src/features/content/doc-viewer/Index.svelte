<script lang="ts">
    import PdfPage from "./parts/PdfPage.svelte";
    import ExcelPage from "./parts/ExcelPage.svelte";
    import ImagePage from "./parts/ImagePage.svelte";
    import TxtPage from "./parts/TxtPage.svelte";
    import type { ProjectFile } from "$lib/stores/projects/projects.svelte";
    import { t } from "$lib/utils/i18n";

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
</script>

{#if file.type === 'PDF'}
    <PdfPage {file} {projectId} {highlights} {onBack} />
{:else if file.type === 'XLSX' || file.type === 'XLS' || file.type === 'CSV'}
    <ExcelPage {file} {projectId} {highlights} {onBack} />
{:else if ['PNG','JPG','JPEG','WEBP','GIF','SVG'].includes(file.type.toUpperCase())}
    <ImagePage {file} {onBack} />
{:else if file.type === 'TXT' || file.type === 'MD' || file.type === 'LOG'}
    <TxtPage {file} {onBack} />
{:else}
    <div class="flex-1 flex items-center justify-center text-(--text-dim) font-bold text-[calc(14px*var(--text-scale))]">{t('docViewer.previewNotAvailable')}</div>
{/if}