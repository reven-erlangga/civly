<script lang="ts">
    import {
        LayoutGrid,
        Calendar,
        FileEdit,
        Archive,
        Trash2,
        Building,
        FileText,
        Briefcase,
        Ticket,
        Activity,
        ListChecks,
        Settings,
        Diamond,
        ZoomIn,
        ZoomOut,
        Minus,
        Plus,
        ArrowLeft,
        FileSpreadsheet,
        Image as ImageIcon,
        FileCode,
        Download,
        Printer,
        Share2,
        CheckCircle2,
        RefreshCw,
        KeyRound,
        Shield,
        Pencil,
    } from "@lucide/svelte";

    let { name, size = 18 }: { name: string; size?: number } = $props();
</script>

{#if name === "m-grid"}
    <LayoutGrid {size} />
{:else if name === "m-calendar"}
    <Calendar {size} />
{:else if name === "m-edit"}
    <FileEdit {size} />
{:else if name === "m-pencil"}
    <Pencil {size} />
{:else if name === "m-cloud"}
    <Archive {size} />
{:else if name === "m-trash"}
    <Trash2 {size} />
{:else if name === "m-box"}
    <Building {size} />
{:else if name === "m-folder" || name === "m-file-pdf" || name === "m-file-txt"}
    <FileText {size} />
{:else if name === "m-file-excel" || name === "m-excel"}
    <FileSpreadsheet {size} />
{:else if name === "m-file-image" || name === "m-image"}
    <ImageIcon {size} />
{:else if name === "m-project"}
    <Briefcase {size} />
{:else if name === "m-ticket"}
    <Ticket {size} />
{:else if name === "m-chart"}
    <Activity {size} />
{:else if name === "m-list"}
    <ListChecks {size} />
{:else if name === "m-gear"}
    <Settings {size} />
{:else if name === "m-arrow-left" || name === "m-back"}
    <ArrowLeft {size} />
{:else if name === "m-check-circle" || name === "m-check"}
    <CheckCircle2 {size} />
{:else if name === "m-refresh" || name === "m-spin"}
    <RefreshCw {size} />
{:else if name === "m-key"}
    <KeyRound {size} />
{:else if name === "m-shield"}
    <Shield {size} />
{:else if name === "m-zoom-in" || name === "m-plus"}
    <ZoomIn {size} />
{:else if name === "m-zoom-out" || name === "m-minus"}
    <ZoomOut {size} />
{:else if name === "m-download"}
    <Download {size} />
{:else if name === "m-print"}
    <Printer {size} />
{:else if name === "m-share"}
    <Share2 {size} />
{:else}
    <Diamond {size} />
{/if}
