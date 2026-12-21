<script lang="ts">
    import { onMount } from "svelte";
    import { fade, scale } from "svelte/transition";
    import { themeState } from "../../theme/stores/theme.svelte";
    import { runBootstrap } from "../services/bootstrap.service";
    import { formatAppVersion, getCachedAppVersion } from "$lib/utils/app-version";

    let { onComplete } = $props<{ onComplete: () => void }>();

    let progress = $state(0);
    let statusText = $state("Memulai aplikasi...");
    let isFadingOut = $state(false);

    onMount(() => {
        // Run real init work (local SQLite preload + optional backend sync) and
        // drive the progress bar from actual task completion, not a fake timer.
        runBootstrap(
            ({ percent, label }) => {
                progress = percent;
                statusText = label;
            },
            () => {
                setTimeout(() => {
                    isFadingOut = true;
                    setTimeout(() => {
                        onComplete();
                    }, 500);
                }, 400);
            },
        );

        return () => {};
    });
</script>

{#if !isFadingOut}
    <div
        class="splash"
        data-theme={themeState.theme}
        out:fade={{ duration: 400 }}
    >
        <!-- Glow accents (pure radial gradients: cheap on low-spec, no filter blur) -->
        <div class="splash__glow splash__glow--pink" aria-hidden="true"></div>
        <div class="splash__glow splash__glow--blue" aria-hidden="true"></div>

        <div class="splash__content" in:scale={{ duration: 600, start: 0.96 }}>
            <!-- Logo -->
            <div class="splash__logo" aria-hidden="true">
                <svg viewBox="0 0 100 100" class="splash__logo-svg">
                    <defs>
                        <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stop-color="#3b82f6" />
                            <stop offset="50%" stop-color="#8b5cf6" />
                            <stop offset="100%" stop-color="#ec4899" />
                        </linearGradient>
                    </defs>
                    <circle class="ring ring--outer" cx="50" cy="50" r="42" />
                    <circle class="ring ring--inner" cx="50" cy="50" r="35" />

                    <path class="hex hex--outline" stroke="url(#logoGrad)" d="M50,18 L82,36 L82,72 L50,90 L18,72 L18,36 Z" />
                    <path class="hex hex--line" stroke="url(#logoGrad)" d="M50,18 L50,90" />
                    <path class="hex hex--line" stroke="url(#logoGrad)" d="M18,36 L50,54 L82,36" />
                    <path class="hex hex--line" stroke="url(#logoGrad)" d="M18,72 L50,54 L82,72" />

                    <circle class="node" cx="50" cy="54" r="4" />
                </svg>
                <div class="splash__logo-glow" aria-hidden="true"></div>
            </div>

            <!-- Brand Typography -->
            <div class="splash__brand">
                <h1 class="splash__title">CIVLY</h1>
                <p class="splash__tagline">Civil Engineering Workspace</p>
            </div>

            <!-- Progress & Status Info -->
            <div class="splash__progress">
                <div class="progress-track" role="progressbar" aria-valuenow={progress} aria-valuemin="0" aria-valuemax="100">
                    <div class="progress-fill" style="width: {progress}%"></div>
                </div>
                <div class="progress-meta">
                    <span class="progress-label">{statusText}</span>
                    <span class="progress-percent">{progress}%</span>
                </div>
            </div>
        </div>

        <div class="splash__footer">
            <span>Powered by Civly Engine {formatAppVersion(getCachedAppVersion())}</span>
        </div>
    </div>
{/if}

<style>
    /* ===== Full-screen splash shell ===== */
    .splash {
        position: fixed;
        inset: 0;
        z-index: 9999999;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        user-select: none;
        font-family: var(--font-main);
        background-color: #0b0b0f;
        color: #ffffff;
        transition: background-color 0.5s ease, color 0.5s ease;
    }

    .splash[data-theme="light"] {
        background-color: #f8fafc;
        color: #0f172a;
    }

    /* ===== Glow accents =====
       Uses pure radial gradients instead of filter: blur() so they render
       cheaply on low-spec machines and low-end integrated GPUs. */
    .splash__glow {
        position: absolute;
        width: 420px;
        height: 420px;
        border-radius: 50%;
        pointer-events: none;
        transition: opacity 0.5s ease;
    }

    .splash__glow--pink {
        top: -10%;
        right: -10%;
        background: radial-gradient(circle, rgba(236, 72, 153, 0.16) 0%, transparent 70%);
        opacity: 1;
    }

    .splash__glow--blue {
        bottom: -10%;
        left: -10%;
        background: radial-gradient(circle, rgba(59, 130, 246, 0.16) 0%, transparent 70%);
        opacity: 1;
    }

    .splash[data-theme="light"] .splash__glow--pink {
        background: radial-gradient(circle, rgba(236, 72, 153, 0.1) 0%, transparent 70%);
    }

    .splash[data-theme="light"] .splash__glow--blue {
        background: radial-gradient(circle, rgba(59, 130, 246, 0.1) 0%, transparent 70%);
    }

    /* ===== Content column ===== */
    .splash__content {
        position: relative;
        z-index: 10;
        display: flex;
        flex-direction: column;
        align-items: center;
        width: 100%;
        max-width: 400px;
        padding: 40px;
        text-align: center;
    }

    /* ===== Logo ===== */
    .splash__logo {
        position: relative;
        width: 100px;
        height: 100px;
        margin-bottom: 28px;
        flex: none;
    }

    .splash__logo-svg {
        width: 100%;
        height: 100%;
        display: block;
    }

    /* Rings */
    .ring {
        fill: none;
        stroke: var(--glass-border);
        transform-origin: center;
    }

    .ring--outer {
        stroke-width: 1;
        stroke-dasharray: 6 12;
        animation: splash-rotate-cw 20s linear infinite;
    }

    .ring--inner {
        stroke-width: 0.5px;
        stroke-dasharray: 4 4;
        animation: splash-rotate-ccw 10s linear infinite;
    }

    /* Hex paths */
    .hex {
        fill: none;
        stroke-linecap: round;
        stroke-linejoin: round;
    }

    .hex--outline {
        stroke-width: 2.5px;
        stroke-dasharray: 300;
        stroke-dashoffset: 300;
        animation: splash-draw 2.5s cubic-bezier(0.4, 0, 0.2, 1) forwards;
    }

    .hex--line {
        stroke-width: 1.5px;
        opacity: 0.4;
        stroke-dasharray: 100;
        stroke-dashoffset: 100;
        animation: splash-draw-inner 2s cubic-bezier(0.4, 0, 0.2, 1) 0.5s forwards;
    }

    /* Pulsing node */
    .node {
        fill: #ec4899;
        opacity: 0;
        animation: splash-pulse 2s infinite ease-in-out 1.5s;
    }

    /* Soft halo behind the logo */
    .splash__logo-glow {
        position: absolute;
        inset: 15px;
        border-radius: 50%;
        z-index: -1;
        background: radial-gradient(circle, rgba(139, 92, 246, 0.25) 0%, transparent 75%);
        animation: splash-glow-pulse 3s infinite alternate;
    }

    .splash[data-theme="light"] .splash__logo-glow {
        background: radial-gradient(circle, rgba(59, 130, 246, 0.15) 0%, transparent 75%);
    }

    /* ===== Brand Typography ===== */
    .splash__brand {
        margin-bottom: 40px;
    }

    .splash__title {
        margin: 0 0 8px;
        font-size: calc(30px * var(--text-scale));
        font-weight: 900;
        letter-spacing: 0.25em;
        padding-left: 0.25em;
        color: #ffffff;
    }

    .splash[data-theme="light"] .splash__title {
        color: #0f172a;
    }

    .splash__tagline {
        margin: 0;
        font-size: calc(11px * var(--text-scale));
        font-weight: 500;
        text-transform: uppercase;
        letter-spacing: 0.15em;
        color: rgba(255, 255, 255, 0.4);
    }

    .splash[data-theme="light"] .splash__tagline {
        color: rgba(15, 23, 42, 0.5);
    }

    /* ===== Progress & Status Info ===== */
    .splash__progress {
        width: 100%;
    }

    .progress-track {
        width: 100%;
        height: 4px;
        background: rgba(255, 255, 255, 0.1);
        border-radius: 9999px;
        overflow: hidden;
        margin-bottom: 12px;
    }

    .splash[data-theme="light"] .progress-track {
        background: rgba(0, 0, 0, 0.1);
    }

    .progress-fill {
        height: 100%;
        background: linear-gradient(90deg, #3b82f6, #8b5cf6, #ec4899);
        border-radius: 9999px;
        transition: width 0.15s ease-out;
        box-shadow: 0 0 10px rgba(139, 92, 246, 0.5);
    }

    .progress-meta {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        font-size: calc(11px * var(--text-scale));
        color: rgba(255, 255, 255, 0.45);
    }

    .splash[data-theme="light"] .progress-meta {
        color: rgba(15, 23, 42, 0.6);
    }

    .progress-label {
        font-weight: 400;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        min-width: 0;
    }

    .progress-percent {
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        flex: none;
    }

    /* ===== Footer ===== */
    .splash__footer {
        position: absolute;
        bottom: 24px;
        z-index: 10;
        font-size: calc(10px * var(--text-scale));
        letter-spacing: 0.05em;
        color: rgba(255, 255, 255, 0.25);
    }

    .splash[data-theme="light"] .splash__footer {
        color: rgba(15, 23, 42, 0.4);
    }

    /* ===== Responsive ===== */
    @media (max-width: 480px) {
        .splash__content {
            padding: 24px;
        }

        .splash__logo {
            width: 84px;
            height: 84px;
            margin-bottom: 22px;
        }

        .splash__glow {
            width: 300px;
            height: 300px;
        }
    }

    @media (max-height: 560px) {
        .splash__logo {
            width: 72px;
            height: 72px;
            margin-bottom: 16px;
        }

        .splash__brand {
            margin-bottom: 22px;
        }

        .splash__footer {
            bottom: 12px;
        }
    }

    /* ===== Low-spec / motion accessibility: kill expensive animations ===== */
    @media (prefers-reduced-motion: reduce) {
        .ring--outer,
        .ring--inner,
        .node,
        .splash__logo-glow {
            animation: none;
        }

        .hex--outline,
        .hex--line {
            animation: none;
            stroke-dashoffset: 0;
        }
    }

    /* ===== Keyframes (only transform/opacity + stroke paint, no layout thrash) ===== */
    @keyframes splash-draw {
        to {
            stroke-dashoffset: 0;
        }
    }

    @keyframes splash-draw-inner {
        to {
            stroke-dashoffset: 0;
        }
    }

    @keyframes splash-pulse {
        0%,
        100% {
            opacity: 0.3;
        }
        50% {
            opacity: 1;
        }
    }

    @keyframes splash-rotate-cw {
        from {
            transform: rotate(0deg);
        }
        to {
            transform: rotate(360deg);
        }
    }

    @keyframes splash-rotate-ccw {
        from {
            transform: rotate(360deg);
        }
        to {
            transform: rotate(0deg);
        }
    }

    @keyframes splash-glow-pulse {
        from {
            opacity: 0.6;
            transform: scale(0.95);
        }
        to {
            opacity: 1;
            transform: scale(1.05);
        }
    }
</style>
