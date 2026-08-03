<script lang="ts">
    import { onMount, onDestroy } from "svelte";
    import { scale } from "svelte/transition";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import { createStickyNoteStore } from "../stores/sticky-note.stores";
    import { t } from "$lib/utils/i18n";
    import { uiState } from "$lib/stores/ui.svelte";
    import { updateStickyNote, updateStickyNoteLocal } from "../services/sticky-note-repository.service";

    // Debounced auto-save timers per note
    let saveTimers = $state<Record<string, ReturnType<typeof setTimeout>>>({});

    function debouncedSave(id: string, title: string, content: string) {
        if (saveTimers[id]) clearTimeout(saveTimers[id]);
        saveTimers[id] = setTimeout(() => {
            updateStickyNoteLocal(id, { title, content }).catch(() => {});
            delete saveTimers[id];
        }, 500);
    }

    const stickyNoteStore = createStickyNoteStore();
    const { filteredNotes, isLoading } = stickyNoteStore;

    // Canvas drag state
    let activeDragId = $state<string | null>(null);
    let dragOffsetX = 0;
    let dragOffsetY = 0;

    // Per-note positions in memory
    let notePositions = $state<Record<string, { x: number; y: number; rotate: number }>>({});

    // Color picker visibility per note
    let showColorPicker = $state<Record<string, boolean>>({});

    const COLORS = [
        { value: "#fff475", label: "Yellow" },
        { value: "#ff7eb9", label: "Pink" },
        { value: "#7afcff", label: "Cyan" },
        { value: "#ccff00", label: "Lime" },
        { value: "#ffb347", label: "Orange" },
        { value: "#b39ddb", label: "Lavender" },
        { value: "#80cbc4", label: "Mint" },
        { value: "#f48fb1", label: "Rose" },
        { value: "#333333", label: "Dark" }
    ];

    onMount(() => {
        stickyNoteStore.loadNotes();
    });

    onDestroy(() => {
        for (const timer of Object.values(saveTimers)) clearTimeout(timer);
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

    function handleAddQuickNote() {
        const randomColor = COLORS[Math.floor(Math.random() * (COLORS.length - 1))].value;
        const tempId = `temp-${crypto.randomUUID()}`;
        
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
        stickyNoteStore.createNoteAndSync(randomColor, tempId);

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

    function toggleColorPicker(id: string) {
        showColorPicker[id] = !showColorPicker[id];
    }

    function pickColor(id: string, color: string) {
        stickyNoteStore.updateNoteColor(id, color);
        showColorPicker[id] = false;
    }

    async function handleBlur(note: any) {
        if (note.id.startsWith("temp-")) return;
        try {
            const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
            await updateStickyNote(serverUrl, {
                id: note.id,
                title: note.title,
                content: note.content
            });
        } catch {
            // ignore
        }
    }

    function handleTitleInput(noteId: string, value: string) {
        const notes = $filteredNotes;
        const note = notes.find((n) => n.id === noteId);
        if (note) {
            note.title = value;
            stickyNoteStore.updateNote(note);
            debouncedSave(noteId, note.title, note.content);
        }
    }

    function handleContentInput(noteId: string, value: string) {
        const notes = $filteredNotes;
        const note = notes.find((n) => n.id === noteId);
        if (note) {
            note.content = value;
            stickyNoteStore.updateNote(note);
            debouncedSave(noteId, note.title, note.content);
        }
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
                <h1 class="text-xl font-black text-[var(--text-main)] tracking-tight m-0">{t('stickyNote.canvasTitle')}</h1>
                <p class="text-[12px] text-[var(--text-dim)] font-medium m-0">{t('stickyNote.canvasDesc')}</p>
            </div>
        </div>

         <div class="flex items-center gap-2">
            {#if $filteredNotes.length > 0}
                <button
                    class="bg-red-500/10 hover:bg-red-500/20 text-red-500 px-3.5 py-2 rounded-xl font-bold text-[13px] flex items-center gap-1.5 transition-all duration-200 border border-red-500/20 shrink-0 cursor-pointer"
                    onclick={() => stickyNoteStore.removeAllNotes()}
                    title="Hapus Semua Catatan"
                >
                    <DynamicIcon name="trash" size={15} />
                    Hapus Semua
                </button>
            {/if}
            <button
                class="bg-[var(--accent)] text-white px-4 py-2 rounded-xl font-bold text-[13px] flex items-center gap-2 transition-all duration-200 shadow-[0_4px_12px_rgba(10,132,255,0.2)] hover:opacity-90 hover:-translate-y-[1px] shrink-0 cursor-pointer"
                onclick={handleAddQuickNote}
            >
                <DynamicIcon name="plus" size={16} />
                + Tambah Sticky
            </button>
        </div>
    </div>


    <!-- Canvas (scroll internal di dalam canvas) -->
    <div bind:this={canvasEl} class="relative flex-1 w-full h-full mt-3 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-card)]/30 backdrop-blur-md overflow-auto select-none">


        <!-- Dot Grid Background -->
        <div class="absolute inset-0 bg-grid-pattern opacity-15 pointer-events-none"></div>

        {#if $isLoading}
            <div class="flex items-center justify-center h-full text-[var(--text-dim)] font-medium">
                Memuat Sticky Notes Board...
            </div>
        {:else}
            {#each $filteredNotes as note, index (note.id)}
                {@const isDark = note.color === "#333333" || note.color?.toLowerCase() === "#333"}
                {@const pos = getPositionForNote(note.id, index)}
                {@const isPickerOpen = showColorPicker[note.id]}




                <div
                    in:scale={{ duration: 250, start: 0.8 }}
                    out:scale={{ duration: 200, start: 0 }}
                    class="absolute w-[230px] flex flex-col shadow-2xl cursor-grab active:cursor-grabbing group will-change-transform {activeDragId === note.id ? 'z-50 scale-[1.05] rotate-0' : 'z-10'}"
                    style="left: 0px; top: 0px; transform: translate3d({pos.x}px, {pos.y}px, 0px) rotate({pos.rotate || 0}deg); background-color: {note.color || '#fff475'}; box-shadow: 0 12px 28px rgba(0,0,0,0.18), 0 4px 10px rgba(0,0,0,0.12); border-radius: 2px; padding: 14px;"
                    onmousedown={(e) => handleMouseDown(e, note.id)}


                    role="button"
                    tabindex="0"
                >
                    <!-- Title Row -->
                    <div class="flex items-center justify-between gap-1 shrink-0 pb-1.5 border-b {isDark ? 'border-white/10' : 'border-black/10'}">
                        <input
                            type="text"
                            value={note.title}
                            oninput={(e) => handleTitleInput(note.id, e.currentTarget.value)}
                            onblur={() => handleBlur(note)}
                            class="bg-transparent font-extrabold text-[15px] outline-none w-full {isDark ? 'text-white' : 'text-[#1c1c1e]'} note-font"
                            placeholder="Judul Note..."
                        />
                        <!-- Color picker trigger (Dua gaya tombol unik berbeda) -->
                        <button
                            type="button"
                            title="Ganti Warna"
                            onclick={() => toggleColorPicker(note.id)}
                            class="p-1.5 rounded-lg shrink-0 opacity-0 group-hover:opacity-100 transition-all duration-200 hover:scale-110 {isDark ? 'bg-white/10 hover:bg-white/25 text-amber-300' : 'bg-black/5 hover:bg-black/15 text-indigo-600'}"
                        >
                            <DynamicIcon name="palette" size={14} />
                        </button>
                        <!-- Delete button -->
                        <button
                            type="button"
                            title="Hapus Note"
                            onclick={() => stickyNoteStore.removeNote(note.id)}
                            class="p-1.5 rounded-lg shrink-0 opacity-0 group-hover:opacity-100 transition-all duration-200 hover:scale-110 {isDark ? 'bg-white/10 hover:bg-red-500/30 text-rose-400' : 'bg-black/5 hover:bg-red-500/20 text-rose-600'}"
                        >
                            <DynamicIcon name="trash" size={14} />
                        </button>
                    </div>


                    <!-- Color Picker Popup -->
                    {#if isPickerOpen}
                        <div
                            class="color-picker absolute top-10 right-1 z-50 rounded-xl p-2 shadow-2xl flex flex-wrap gap-1.5 w-[120px] border {isDark ? 'bg-[#222] border-white/10' : 'bg-white border-black/10'}"
                            role="dialog"
                        >
                            {#each COLORS as c}
                                <button
                                    type="button"
                                    title={c.label}
                                    onclick={() => pickColor(note.id, c.value)}
                                    class="w-7 h-7 rounded-full border-2 transition-transform hover:scale-110 active:scale-95 cursor-pointer {note.color === c.value ? 'border-blue-500 scale-110' : 'border-transparent'}"
                                    style="background-color: {c.value};"
                                ></button>
                            {/each}
                        </div>
                    {/if}

                    <!-- Textarea -->
                    <textarea
                        value={note.content}
                        oninput={(e) => handleContentInput(note.id, e.currentTarget.value)}
                        onblur={() => handleBlur(note)}
                        class="w-full flex-1 bg-transparent resize-none outline-none text-[14px] font-normal leading-relaxed mt-1.5 scrollbar-none note-font {isDark ? 'text-white/90' : 'text-[#2c2c2e]'}"
                        rows="5"
                        placeholder="Tuliskan catatan langsung di sini..."
                    ></textarea>

                    <!-- Footer -->
                    <div class="flex items-center justify-between text-[9.5px] font-bold shrink-0 pt-1 {isDark ? 'text-white/50' : 'text-black/50'}">
                        <span>{note.createdAt ? new Date(note.createdAt).toLocaleDateString("id-ID") : "Baru"}</span>
                        <span class="uppercase tracking-widest text-[8.5px]">{t('stickyNote.sticky')}</span>
                    </div>
                </div>
            {/each}
        {/if}
    </div>
</div>

<style>
    @import url('https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&display=swap');

    .note-font {
        font-family: 'Caveat', cursive, 'Segoe Print', sans-serif;
    }

    .bg-grid-pattern {
        background-image: radial-gradient(var(--text-main) 1px, transparent 1px);
        background-size: 24px 24px;
    }

    .scrollbar-none::-webkit-scrollbar {
        display: none;
    }
    .scrollbar-none {
        -ms-overflow-style: none;
        scrollbar-width: none;
    }
</style>
