<script lang="ts">
    export type SpotlightState = "active" | "next" | "last";

    let {
        label,
        state = "active",
        type = "button",
        class: className = "",
        ariaLabel = undefined,
        tabindex = 0,
        onclick = () => {}
    } = $props<{
        label: string;
        state?: SpotlightState;
        type?: "button" | "submit" | "reset";
        class?: string;
        ariaLabel?: string;
        tabindex?: number;
        onclick?: () => void;
    }>();
</script>

<button
    class={`spotlight ${className}`.trim()}
    class:is-active={state === "active"}
    class:is-next={state === "next"}
    class:is-last={state === "last"}
    {type}
    {tabindex}
    aria-label={ariaLabel ?? label}
    onclick={onclick}
>
    <span class="spotlight-label">{label}</span>
</button>

<style>
    .spotlight {
        width: auto;
        height: 30px;
        position: absolute;
        top: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 0 14px;
        border-radius: 10px;
        border: 1px solid rgba(124, 124, 138, 0.32);
        background: #34323b;
        color: #8f97a8;
        box-shadow: 0 8px 20px rgba(10, 12, 18, 0.2);
        cursor: pointer;
        text-align: center;
        transform-origin: center center;
        transition:
            transform 420ms cubic-bezier(0.16, 1, 0.3, 1),
            opacity 420ms ease,
            box-shadow 420ms ease,
            border-color 420ms ease,
            background-color 420ms ease,
            color 420ms ease;
    }

    .spotlight:focus-visible {
        outline: 2px solid color-mix(in srgb, var(--accent) 62%, white 38%);
        outline-offset: 2px;
    }

    .spotlight.is-active {
        z-index: 3;
        left: 14px;
        right: 14px;
        opacity: 1;
        background: var(--accent);
        color: #fff;
        border-color: color-mix(in srgb, var(--accent) 76%, white 24%);
        box-shadow: 0 10px 24px color-mix(in srgb, var(--accent) 28%, transparent);
        transform: translateY(8px) scale(1);
        pointer-events: auto;
    }

    .spotlight.is-active:hover {
        border-color: color-mix(in srgb, var(--accent) 72%, white 28%);
        box-shadow: 0 14px 30px color-mix(in srgb, var(--accent) 34%, transparent);
        transform: translateY(7px) scale(1.015);
    }

    .spotlight.is-next {
        z-index: 2;
        left: 7px;
        right: 7px;
        opacity: 0.28;
        background: rgba(69, 65, 77, 0.56);
        color: rgba(154, 163, 181, 0.5);
        border-color: rgba(141, 149, 166, 0.12);
        box-shadow: 0 6px 16px rgba(10, 12, 18, 0.12);
        transform: translateY(4px) scale(0.992);
        pointer-events: none;
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
    }

    .spotlight.is-last {
        z-index: 1;
        left: 0;
        right: 0;
        opacity: 0.12;
        background: rgba(42, 40, 49, 0.42);
        color: rgba(123, 130, 145, 0.32);
        border-color: rgba(114, 120, 136, 0.08);
        box-shadow: 0 4px 12px rgba(10, 12, 18, 0.08);
        transform: translateY(0) scale(0.985);
        pointer-events: none;
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
    }

    .spotlight.is-next .spotlight-label,
    .spotlight.is-last .spotlight-label {
        opacity: 0;
    }

    .spotlight-label {
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.03em;
    }
</style>
