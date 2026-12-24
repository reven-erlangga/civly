<script lang="ts">
    import { scale } from "svelte/transition";
    import { DynamicIcon } from "$lib/components/atoms";
    import { t, getLocaleTag } from "$lib/utils/i18n";
    import type { StickyNote } from "../shared/types/sticky-note.type";
    import {
        showColorPicker,
        toggleColorPicker,
        handleTitleInput,
        handleContentInput,
        handleBlur,
    } from "./stores/edit-sticky-note.stores";
    import ColorPickerPopup from "./parts/ColorPickerPopup.svelte";
    import { removingIds, removeNote } from "../remove/stores/remove-sticky-note.stores";

    interface Props {
        note: StickyNote;
        pos: { x: number; y: number; rotate: number };
        isDark?: boolean;
        isDragging?: boolean;
        onMouseDown?: (e: MouseEvent, id: string) => void;
    }

    let { note, pos, isDark = false, isDragging = false, onMouseDown = () => {} }: Props = $props();

    const isPickerOpen = $derived(Boolean($showColorPicker[note.id]));
</script>

<div
    in:scale={{ duration: 250, start: 0.8 }}
    out:scale={{ duration: 200, start: 0 }}
    class="absolute w-[230px] flex flex-col shadow-2xl cursor-grab active:cursor-grabbing group will-change-transform {isDragging ? 'z-50 scale-[1.05] rotate-0' : 'z-10'}"
    style="left: 0px; top: 0px; transform: translate3d({pos.x}px, {pos.y}px, 0px) rotate({pos.rotate || 0}deg); background-color: {note.color || '#fff475'}; box-shadow: 0 12px 28px rgba(0,0,0,0.18), 0 4px 10px rgba(0,0,0,0.12); border-radius: 2px; padding: 14px;"
    onmousedown={(e) => onMouseDown(e, note.id)}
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
            class="bg-transparent font-extrabold text-[calc(15px*var(--text-scale))] outline-none w-full {isDark ? 'text-white' : 'text-[#1c1c1e]'} note-font"
            placeholder={t('stickyNote.titlePlaceholder')}
        />
        <!-- Color picker trigger -->
        <button
            type="button"
            title={t('sticky.changeColor')}
            onclick={() => toggleColorPicker(note.id)}
            class="p-1.5 rounded-lg shrink-0 opacity-0 group-hover:opacity-100 transition-all duration-200 hover:scale-110 {isDark ? 'bg-white/10 hover:bg-white/25 text-amber-300' : 'bg-black/5 hover:bg-black/15 text-indigo-600'}"
        >
            <DynamicIcon name="palette" size={14} />
        </button>
        <!-- Delete button -->
        <button
            type="button"
            title={t('sticky.deleteNote')}
            onclick={() => removeNote(note.id)}
            disabled={$removingIds.includes(note.id)}
            class="p-1.5 rounded-lg shrink-0 opacity-0 group-hover:opacity-100 transition-all duration-200 hover:scale-110 disabled:opacity-40 {isDark ? 'bg-white/10 hover:bg-red-500/30 text-rose-400' : 'bg-black/5 hover:bg-red-500/20 text-rose-600'}"
        >
            <DynamicIcon name="trash" size={14} />
        </button>
    </div>

    <!-- Color Picker Popup -->
    {#if isPickerOpen}
        <ColorPickerPopup noteId={note.id} currentColor={note.color} {isDark} />
    {/if}

    <!-- Textarea -->
    <textarea
        value={note.content}
        oninput={(e) => handleContentInput(note.id, e.currentTarget.value)}
        onblur={() => handleBlur(note)}
        class="w-full flex-1 bg-transparent resize-none outline-none text-[calc(14px*var(--text-scale))] font-normal leading-relaxed mt-1.5 scrollbar-none note-font {isDark ? 'text-white/90' : 'text-[#2c2c2e]'}"
        rows="5"
        placeholder={t('sticky.writeHere')}
    ></textarea>

    <!-- Footer -->
    <div class="flex items-center justify-between text-[calc(9.5px*var(--text-scale))] font-bold shrink-0 pt-1 {isDark ? 'text-white/50' : 'text-black/50'}">
        <span>{note.createdAt ? new Date(note.createdAt).toLocaleDateString(getLocaleTag()) : t('common.new')}</span>
        <span class="uppercase tracking-widest text-[calc(8.5px*var(--text-scale))]">{t('stickyNote.sticky')}</span>
    </div>
</div>

<style>
    @import url('https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&display=swap');

    .note-font {
        font-family: 'Caveat', cursive, 'Segoe Print', sans-serif;
    }

    .scrollbar-none::-webkit-scrollbar {
        display: none;
    }
    .scrollbar-none {
        -ms-overflow-style: none;
        scrollbar-width: none;
    }
</style>
