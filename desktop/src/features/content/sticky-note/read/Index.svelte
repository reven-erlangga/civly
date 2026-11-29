<script lang="ts">
    import { onMount, onDestroy } from "svelte";
    import { DynamicIcon, Skeleton } from "$lib/components/atoms";
    import { createStickyNoteStore } from "./stores/sticky-note.stores";
    import { t } from "$lib/utils/i18n";
    import { clearSaveTimers } from "../edit/stores/edit-sticky-note.stores";
    import CreateStickyNote from "../create/Index.svelte";
    import RemoveStickyNotes from "../remove/Index.svelte";
    import StickyNoteCard from "../edit/Index.svelte";

    const stickyNoteStore = createStickyNoteStore();
    const { filteredNotes, isLoading } = stickyNoteStore;

    // Canvas drag state
    let activeDragId = $state<string | null>(null);
    let dragOffsetX = 0;
    let dragOffsetY = 0;

    // Per-note positions in memory
    let notePositions = $state<Record<string, { x: number; y: number; rotate: number }>>({});

    onMount(() => {
        stickyNoteStore.loadNotes();
    });

    onDestroy(() => {
        clearSaveTimers();
    });

    $effect(() => {
        // Init position for notes loaded from server
        $filteredNotes.forEach((note, index) => {
            if (!notePositions[note.id]) {
                const cols = 5;
                const col = index % cols;
                const row = Math.floor(index / cols);
                const jitterX = (Math.random() - 0.5) * 30;
                const jitterY = (Math.random() - 0.5) * 30;
                notePositions[note.id] = {
                    x: Math.max(10, 30 + col * 250 + jitterX),
                    y: Math.max(10, 30 + row * 250 + jitterY),
                    rotate: ((index * 17) % 7) - 3
                };
            }
        });
    });

    let dragFrameId: number | null = null;

    function handleMouseDown(e: MouseEvent, id: string) {
        if ((e.target as HTMLElement).closest("textarea, input, button, .color-picker")) return;
        activeDragId = id;
        const pos = notePositions[id] || { x: 30, y: 30, rotate: 0 };
        dragOffsetX = e.clientX - pos.x;
        dragOffsetY = e.clientY - pos.y;
        window.addEventListener("mousemove", handleMouseMove);
        window.addEventListener("mouseup", handleMouseUp);
    }

    function handleMouseMove(e: MouseEvent) {
        if (!activeDragId) return;
        if (dragFrameId !== null) return;

        const clientX = e.clientX;
        const clientY = e.clientY;

        dragFrameId = requestAnimationFrame(() => {
            if (activeDragId) {
                notePositions[activeDragId] = {
                    x: Math.max(10, clientX - dragOffsetX),
                    y: Math.max(10, clientY - dragOffsetY),
                    rotate: notePositions[activeDragId]?.rotate ?? 0
                };
            }
            dragFrameId = null;
        });
    }

    function handleMouseUp() {
        activeDragId = null;
        if (dragFrameId !== null) {
            cancelAnimationFrame(dragFrameId);
            dragFrameId = null;
        }
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
    }

    function getPositionForNote(noteId: string, index: number): { x: number; y: number; rotate: number } {
        if (notePositions[noteId]) {
            return notePositions[noteId];
        }
        const cols = 6;
        const col = index % cols;
        const row = Math.floor(index / cols);
        // Simple deterministic pseudo-random rotation and jitter based on index
        const rotate = ((index * 17) % 7) - 3; // -3deg to +3deg tilt
        const jitterX = ((index * 13) % 25) - 12;
        const jitterY = ((index * 7) % 25) - 12;
        return {
            x: Math.max(10, 24 + col * 255 + jitterX),
            y: Math.max(10, 24 + row * 255 + jitterY),
            rotate
        };
    }

    // Ref container canvas
    let canvasEl = $state<HTMLDivElement | null>(null);

    // Place a newly created note at a nice spot on the canvas and scroll to it.
    function positionNewNote(tempId: string) {
        const count = $filteredNotes.length;
        const cols = 6;
        const col = count % cols;
        const row = Math.floor(count / cols);
        const rotate = (Math.random() - 0.5) * 6; // -3deg to +3deg tilt
        const jitterX = (Math.random() - 0.5) * 24;
        const jitterY = (Math.random() - 0.5) * 24;
        const pos = {
            x: Math.max(10, 24 + col * 255 + jitterX),
            y: Math.max(10, 24 + row * 255 + jitterY),
            rotate
        };

        notePositions[tempId] = pos;

        // Auto scroll smooth ke posisi sticky note baru jika berada di luar/di bawah viewport canvas
        setTimeout(() => {
            if (canvasEl) {
                canvasEl.scrollTo({
                    top: Math.max(0, pos.y - 40),
                    behavior: "smooth"
                });
            }
        }, 50);
    }
</script>

<div class="flex flex-col h-full w-full p-4 animate-up overflow-hidden">
    <!-- Header -->
    <div class="flex items-center justify-between gap-4 pb-3 border-b border-[var(--glass-border)] shrink-0">
        <div class="flex items-center gap-2.5">
            <div class="p-2 rounded-xl bg-[var(--accent-dim)] text-[var(--accent)]">
                <DynamicIcon name="sticky-note" size={22} />
            </div>
            <div>
                <h1 class="text-[calc(20px*var(--text-scale))] font-black text-[var(--text-main)] tracking-tight m-0">{t('stickyNote.canvasTitle')}</h1>
                <p class="text-[calc(12px*var(--text-scale))] text-[var(--text-dim)] font-medium m-0">{t('stickyNote.canvasDesc')}</p>
            </div>
        </div>

         <div class="flex items-center gap-2">
            {#if $filteredNotes.length > 0}
                <RemoveStickyNotes />
            {/if}
            <CreateStickyNote canvasEl={canvasEl} onNoteCreated={positionNewNote} />
        </div>
    </div>


    <!-- Canvas (scroll internal di dalam canvas) -->
    <div bind:this={canvasEl} class="relative flex-1 w-full h-full mt-3 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-card)]/30 backdrop-blur-md overflow-auto select-none">


        <!-- Dot Grid Background -->
        <div class="absolute inset-0 bg-grid-pattern opacity-15 pointer-events-none"></div>

        {#if $isLoading}
            <!-- Shimmer skeleton: sticky-note cards on the canvas -->
            <div class="relative w-full h-full p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 content-start" aria-busy="true" aria-label={t('common.loading')}>
                {#each Array(6) as _}
                    <Skeleton class="h-40 w-full" radius="14px" />
                {/each}
            </div>
        {:else}
            {#each $filteredNotes as note, index (note.id)}
                {@const isDark = note.color === "#333333" || note.color?.toLowerCase() === "#333"}
                {@const pos = getPositionForNote(note.id, index)}

                <StickyNoteCard
                    {note}
                    {pos}
                    {isDark}
                    isDragging={activeDragId === note.id}
                    onMouseDown={handleMouseDown}
                />
            {/each}
        {/if}
    </div>
</div>

<style>
    .bg-grid-pattern {
        background-image: radial-gradient(var(--text-main) 1px, transparent 1px);
        background-size: 24px 24px;
    }
</style>
