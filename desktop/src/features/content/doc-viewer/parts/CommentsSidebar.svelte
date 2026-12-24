<script lang="ts">
    import { X, Play, Pause, MessageSquare } from "@lucide/svelte";
    import { t } from "$lib/utils/i18n";

let {
        highlights = [] as any[],
        onScrollTo = (_paraId: string) => {},
        onRemove = (_id: string) => {},
        playingAudioId = null as string | null,
        playingAudioCurrentTime = 0,
        playingAudioDuration = 0,
        playingAudioPaused = true,
        onTogglePlay = (_hl: any) => {},
        onWaveformClick = (_e: MouseEvent, _hl: any) => {},
        onEdit = (_id: string, _text: string) => {},
        onUpdateComment = (_id: string) => {},
        editingCommentId = null as string | null,
        commentInputText = "",
    }: {
        highlights?: any[];
        onScrollTo?: (paraId: string) => void;
        onRemove?: (id: string) => void;
        playingAudioId?: string | null;
        playingAudioCurrentTime?: number;
        playingAudioDuration?: number;
        playingAudioPaused?: boolean;
        onTogglePlay?: (hl: any) => void;
        onWaveformClick?: (e: MouseEvent, hl: any) => void;
        onEdit?: (id: string, text: string) => void;
        onUpdateComment?: (id: string) => void;
        editingCommentId?: string | null;
        commentInputText?: string;
    } = $props();

    function formatTime(seconds: number): string {
        if (isNaN(seconds) || !isFinite(seconds)) return "0:00";
        return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
    }
</script>

<div class="w-[300px] shrink-0 border-l border-(--glass-border) flex flex-col overflow-hidden">
    <div class="px-4 py-3 border-b border-(--glass-border) shrink-0">
        <h3 class="text-[calc(14px*var(--text-scale))] font-black text-(--text-main) m-0">{t('docViewer.commentSection').replace('{count}', String(highlights.length))}</h3>
        <p class="text-[calc(11px*var(--text-scale))] font-bold text-(--text-dim) m-0 mt-0.5">{t('docViewer.selectTextHint')}</p>
    </div>
    <div class="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
        {#each highlights as hl (hl.id)}
            <div class="p-3 rounded-[12px] bg-(--bg-card) cursor-pointer hover:bg-(--accent-dim) transition-colors" onclick={() => onScrollTo(hl.paraId)} role="presentation">
                <div class="flex items-center gap-2 mb-1.5">
                    <span class="w-[22px] h-[22px] rounded-full bg-(--accent) text-white text-[calc(9px*var(--text-scale))] font-extrabold flex items-center justify-center shrink-0">FR</span>
                    <span class="text-[calc(11px*var(--text-scale))] font-bold text-(--text-dim)">{new Date(hl.createdAt).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</span>
                    <button onclick={(e) => { e.stopPropagation(); onRemove(hl.id); }} aria-label={t('docViewer.deleteComment')} title={t('common.delete')} class="ml-auto p-0.5 rounded-[4px] border-none bg-transparent text-(--text-dim) cursor-pointer hover:text-(--color-danger) transition-colors">
                        <X size={12} stroke-width={2.5} />
                    </button>
                </div>
                <div class="text-[calc(11px*var(--text-scale))] italic text-(--text-dim) mb-1.5 pl-2 border-l-3 break-words whitespace-pre-wrap" class:border-[#fbc02d]={hl.color==='yellow'} class:border-[#388e3c]={hl.color==='green'} class:border-[#1976d2]={hl.color==='blue'} class:border-[#d81b60]={hl.color==='pink'}>"{hl.text}"</div>
                {#if hl.comment}
                    {#if editingCommentId === hl.id}
                        <div class="flex gap-1" onclick={(e) => e.stopPropagation()} role="presentation">
                            <input type="text" bind:value={commentInputText} class="flex-1 text-[calc(11px*var(--text-scale))] font-bold px-2 py-1 rounded-[6px] bg-(--glass-border) border-none outline-none text-(--text-main)" />
                            <button onclick={() => onUpdateComment(hl.id)} class="px-2 py-1 rounded-[6px] border-none bg-(--accent) text-white text-[calc(10px*var(--text-scale))] font-bold cursor-pointer">{t('common.save')}</button>
                            <button onclick={() => onUpdateComment('__cancel__')} class="px-2 py-1 rounded-[6px] border border-(--glass-border) bg-transparent text-(--text-dim) text-[calc(10px*var(--text-scale))] font-bold cursor-pointer">{t('common.cancel')}</button>
                        </div>
                    {:else}
                        <div class="text-[calc(12px*var(--text-scale))] font-bold text-(--text-main) mb-1 break-words whitespace-pre-wrap">{hl.comment}</div>
                        <button onclick={(e) => { e.stopPropagation(); onEdit(hl.id, hl.comment || ''); }} class="text-[calc(10px*var(--text-scale))] font-extrabold text-(--accent) cursor-pointer bg-transparent border-none p-0 hover:underline">{t('common.edit')}</button>
                    {/if}
                {/if}
                {#if hl.audioUrl}
                    <div class="flex items-center gap-2 mt-1.5 p-2 rounded-[8px] bg-(--bg-main)" onclick={(e) => e.stopPropagation()} role="presentation">
                        <button onclick={() => onTogglePlay(hl)} class="w-[28px] h-[28px] rounded-[8px] flex items-center justify-center border-none cursor-pointer bg-(--accent)/10 text-(--accent) hover:bg-(--accent)/20 transition-colors">
                            {#if playingAudioId === hl.id && !playingAudioPaused}
                                <Pause size={10} />
                            {:else}
                                <Play size={10} />
                            {/if}
                        </button>
                        <div class="flex-1 h-[24px] rounded-[6px] bg-(--glass-border) flex items-center gap-px px-1 overflow-hidden cursor-pointer" onclick={(e) => onWaveformClick(e, hl)} role="presentation">
                            {#each [30,50,25,75,45,65,35,85,45,60,25,55,35,70,40,50] as h, i}
                                {@const bp = i / 16}
                                {@const cp = playingAudioId === hl.id ? (playingAudioCurrentTime / (playingAudioDuration || 1)) : 0}
                                <span class="w-[8px] rounded-full" class:bg-(--accent)!={cp >= bp} class:bg-(--text-dim)!={cp < bp} style="height:{h}%"></span>
                            {/each}
                        </div>
                        <span class="text-[calc(10px*var(--text-scale))] font-bold text-(--text-dim) min-w-[30px]">{playingAudioId === hl.id ? formatTime(playingAudioCurrentTime) : formatTime(hl.audioDuration || 0)}</span>
                    </div>
                    {#if hl.audioTranscript}
                        <div class="flex gap-1 mt-1 text-[calc(11px*var(--text-scale))] text-(--text-dim) font-bold break-words whitespace-pre-wrap"><MessageSquare size={10} stroke-width={2} class="shrink-0 mt-0.5" /><span>{hl.audioTranscript}</span></div>
                    {/if}
                {/if}
            </div>
        {:else}
            <div class="flex flex-col items-center justify-center py-10 text-(--text-dim)">
                <p class="text-[calc(12px*var(--text-scale))] font-bold mt-2">{t('docViewer.commentEmpty')}</p>
            </div>
        {/each}
    </div>
</div>

