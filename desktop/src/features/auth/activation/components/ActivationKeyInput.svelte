<script lang="ts">
    interface Props {
        keys?: string[];
        disabled?: boolean;
        onChange?: (index: number, value: string) => void;
        onBackspace?: (index: number) => void;
        onPasteText?: (value: string) => void;
    }

    let {
        keys = [],
        disabled = false,
        onChange = (_index: number, _value: string) => {},
        onBackspace = (_index: number) => {},
        onPasteText = (_value: string) => {}
    }: Props = $props();

    let inputRefs: Array<HTMLInputElement | null> = [];

    function focusInput(index: number) {
        inputRefs[index]?.focus();
    }

    function handleInput(index: number, event: Event) {
        const input = event.target as HTMLInputElement;
        const nextValue = input.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(-1);

        onChange(index, nextValue);

        if (nextValue && index < keys.length - 1) {
            focusInput(index + 1);
        }
    }

    function handleKeyDown(index: number, event: KeyboardEvent) {
        if (event.key !== "Backspace") return;

        if (keys[index]) {
            onBackspace(index);
            return;
        }

        if (index <= 0) return;

        onBackspace(index - 1);
        focusInput(index - 1);
    }

    function handlePaste(event: ClipboardEvent) {
        event.preventDefault();
        onPasteText(event.clipboardData?.getData("text") ?? "");
    }
</script>

<div class="key-flow" onpaste={handlePaste} role="presentation">
    {#each [0, 1, 2, 3] as section}
        <div class="block">
            {#each Array(4) as _, i}
                {@const idx = section * 4 + i}
                <input
                    bind:this={inputRefs[idx]}
                    type="text"
                    class="key-box"
                    maxlength="1"
                    value={keys[idx] ?? ""}
                    oninput={(event) => handleInput(idx, event)}
                    onkeydown={(event) => handleKeyDown(idx, event)}
                    {disabled}
                />
            {/each}
        </div>
        {#if section < 3}
            <span class="sep">-</span>
        {/if}
    {/each}
</div>

<style>
    .key-flow {
        display: flex;
        align-items: center;
        gap: 8px;
    }

    .block {
        display: flex;
        gap: 4px;
    }

    .key-box {
        width: 36px;
        height: 36px;
        padding: 0;
        text-align: center;
        text-transform: uppercase;
        font-size: 17px;
        font-weight: 800;
        color: #000;
        background: var(--bg-card);
        border: 1.5px solid var(--glass-border);
        border-radius: 10px;
        transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
    }

    .key-box:focus {
        background: #fff;
        border-color: var(--accent);
        outline: none;
        box-shadow: 0 0 0 4px var(--accent-dim);
    }

    .key-box:disabled {
        opacity: 0.7;
        cursor: not-allowed;
    }

    .sep {
        margin: 0 2px;
        font-size: 18px;
        font-weight: 900;
        color: #ddd;
    }
</style>
