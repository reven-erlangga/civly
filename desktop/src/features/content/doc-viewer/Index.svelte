<script lang="ts">
    import PdfPage from "./pages/PdfPage.svelte";
    import ExcelPage from "./pages/ExcelPage.svelte";
    import ImagePage from "./pages/ImagePage.svelte";
    import TxtPage from "./pages/TxtPage.svelte";
    import type { ProjectFile } from "$lib/stores/projects.svelte";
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
    <div class="flex-1 flex items-center justify-center text-(--text-dim) font-bold text-[14px]">{t('docViewer.previewNotAvailable')}</div>
{/if}