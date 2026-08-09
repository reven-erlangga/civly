<script lang="ts">
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import { uiState } from "$lib/stores/ui.svelte";
    import { uploadCompanyLogo } from "../services/company-repository.service";

    let {
        value = "",
        onChange = (_logo: string) => {},
        disabled = false,
    }: {
        value?: string;
        onChange?: (logo: string) => void;
        disabled?: boolean;
    } = $props();

    let fileInput: HTMLInputElement;
    let busy = $state(false);
    let error = $state("");

    function pick() {
        if (busy || disabled) return;
        fileInput?.click();
    }

    async function handleFile(e: Event) {
        const input = e.target as HTMLInputElement;
        const file = input.files?.[0];
        input.value = "";
        if (!file) return;

        if (!file.type.startsWith("image/")) {
            error = "Pilih file gambar (PNG, JPG, WEBP, SVG).";
            return;
        }
        if (file.size > 2 * 1024 * 1024) {
            error = "Ukuran logo maksimal 2 MB.";
            return;
        }

        error = "";
        busy = true;
        try {
            const dataUrl = await readAsDataUrl(file);
            // Show locally immediately (works offline), then swap in a hosted URL
            // when connected to the backend.
            onChange(dataUrl);
            const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
            if (uiState.isBackendConnected && serverUrl) {
                const url = await uploadCompanyLogo(serverUrl, file);
                if (url) onChange(url);
            }
        } catch {
            error = "Gagal membaca file gambar.";
        } finally {
            busy = false;
        }
    }

    function readAsDataUrl(file: File): Promise<string> {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ""));
            reader.onerror = () => reject(reader.error || new Error("read error"));
            reader.readAsDataURL(file);
        });
    }
</script>

<div class="flex flex-col gap-2">
    <label for="company-logo-input" class="text-[calc(12px*var(--text-scale))] font-bold text-[var(--text-main)] flex items-center gap-1">
        Logo Perusahaan
    </label>

    <div class="flex items-center gap-4">
        <!-- Preview -->
        <div
            class="w-16 h-16 rounded-2xl border-[1.5px] border-[var(--glass-border)] bg-[var(--bg-card)] flex items-center justify-center overflow-hidden shrink-0 transition-all"
            class:border-[var(--accent)]!={!!value}
        >
            {#if value}
                <img
                    src={value}
                    alt="Logo perusahaan"
                    class="w-full h-full object-contain p-1.5"
                />
            {:else}
                <span class="text-[var(--text-dim)] flex items-center justify-center">
                    <DynamicIcon name="m-building" size={26} />
                </span>
            {/if}
        </div>

        <div class="flex flex-col gap-1.5">
            <div class="flex items-center gap-2">
                <button
                    type="button"
                    onclick={pick}
                    disabled={disabled || busy}
                    class="h-9 px-3.5 rounded-xl border-[1.5px] border-[var(--glass-border)] bg-[var(--bg-card)] text-[var(--text-main)] text-[calc(12px*var(--text-scale))] font-bold cursor-pointer transition-all hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50 flex items-center gap-1.5"
                >
                    {#if busy}
                        <span class="w-3.5 h-3.5 rounded-full border-2 border-[var(--accent)]/30 border-t-[var(--accent)] animate-spin"></span>
                        <span>Mengunggah...</span>
                    {:else}
                        <DynamicIcon name="m-cloud" size={14} />
                        <span>Unggah Logo</span>
                    {/if}
                </button>
                {#if value}
                    <button
                        type="button"
                        onclick={() => { onChange(""); error = ""; }}
                        disabled={busy}
                        class="h-9 px-3 rounded-xl text-(--color-danger) text-[calc(12px*var(--text-scale))] font-bold cursor-pointer transition-all hover:bg-(--color-danger)/10 disabled:opacity-50"
                    >
                        Hapus
                    </button>
                {/if}
            </div>
            <span class="text-[calc(11px*var(--text-scale))] text-[var(--text-dim)]">
                {uiState.isBackendConnected ? "PNG / JPG / WEBP / SVG, maks. 2 MB" : "PNG / JPG / WEBP / SVG, maks. 2 MB (disimpan lokal)"}
            </span>
            {#if error}
                <span class="text-[calc(11px*var(--text-scale))] font-medium text-red-500">{error}</span>
            {/if}
        </div>
    </div>

    <input id="company-logo-input" bind:this={fileInput} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden onchange={handleFile} />
</div>
