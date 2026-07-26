<script lang="ts">
    import { onMount } from "svelte";
    import { fade, scale } from "svelte/transition";
    import { themeState } from "../../theme/stores/theme.svelte";
    import { splashSteps } from "../services/splash.service";

    let { onComplete } = $props<{ onComplete: () => void }>();

    let progress = $state(0);
    let statusText = $state("Memulai aplikasi...");
    let isFadingOut = $state(false);

    onMount(() => {
        const interval = setInterval(() => {
            if (progress < 100) {
                progress += Math.floor(Math.random() * 8) + 4;
                if (progress > 100) progress = 100;

                const matchingStep = splashSteps.find(step => progress <= step.limit);
                if (matchingStep) {
                    statusText = matchingStep.text;
                }
            } else {
                clearInterval(interval);
                setTimeout(() => {
                    isFadingOut = true;
                    setTimeout(() => {
                        onComplete();
                    }, 500);
                }, 400);
            }
        }, 120);

        return () => clearInterval(interval);
    });
</script>

{#if !isFadingOut}
    <div 
        class="fixed inset-0 z-[9999999] flex flex-col items-center justify-center overflow-hidden select-none font-sans transition-colors duration-500 bg-gray-950 text-white data-[theme=light]:bg-slate-50 data-[theme=light]:text-slate-900"
        data-theme={themeState.theme}
        out:fade={{ duration: 400 }}
    >
        <!-- Glow Orbs -->
        <div class="absolute rounded-full blur-[120px] pointer-events-none transition-all duration-500 opacity-15 data-[theme=light]:opacity-[0.08] data-[theme=light]:blur-[100px] -top-[10%] -right-[10%] w-[400px] h-[400px] bg-[radial-gradient(circle,#ec4899_0%,transparent_70%)]" data-theme={themeState.theme}></div>
        <div class="absolute rounded-full blur-[120px] pointer-events-none transition-all duration-500 opacity-15 data-[theme=light]:opacity-[0.08] data-[theme=light]:blur-[100px] -bottom-[10%] -left-[10%] w-[500px] h-[500px] bg-[radial-gradient(circle,#3b82f6_0%,transparent_70%)]" data-theme={themeState.theme}></div>
        
        <div class="relative z-10 flex flex-col items-center w-full max-w-[400px] p-10 text-center" in:scale={{ duration: 600, start: 0.96 }}>
            <!-- Logo -->
            <div class="relative w-[100px] h-[100px] mb-7">
                <svg viewBox="0 0 100 100" class="w-full h-full" aria-hidden="true">
                    <defs>
                        <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stop-color="#3b82f6" />
                            <stop offset="50%" stop-color="#8b5cf6" />
                            <stop offset="100%" stop-color="#ec4899" />
                        </linearGradient>
                    </defs>
                    <circle cx="50" cy="50" r="42" class="fill-none stroke-[var(--glass-border)] stroke-1" style="stroke-dasharray: 6 12; transform-origin: center; animation: rotate-cw 20s linear infinite;" />
                    <circle cx="50" cy="50" r="35" class="fill-none stroke-[var(--glass-border)] stroke-[0.5px]" style="stroke-dasharray: 4 4; transform-origin: center; animation: rotate-ccw 10s linear infinite;" />
                    
                    <path class="fill-none stroke-[url(#logoGrad)] stroke-[2.5px] stroke-round stroke-join" style="stroke-dasharray: 300; stroke-dashoffset: 300; animation: draw 2.5s cubic-bezier(0.4, 0, 0.2, 1) forwards;" d="M50,18 L82,36 L82,72 L50,90 L18,72 L18,36 Z" />
                    <path class="fill-none stroke-[url(#logoGrad)] stroke-[1.5px] opacity-40 stroke-round stroke-join" style="stroke-dasharray: 100; stroke-dashoffset: 100; animation: draw-inner 2s cubic-bezier(0.4, 0, 0.2, 1) 0.5s forwards;" d="M50,18 L50,90" />
                    <path class="fill-none stroke-[url(#logoGrad)] stroke-[1.5px] opacity-40 stroke-round stroke-join" style="stroke-dasharray: 100; stroke-dashoffset: 100; animation: draw-inner 2s cubic-bezier(0.4, 0, 0.2, 1) 0.5s forwards;" d="M18,36 L50,54 L82,36" />
                    <path class="fill-none stroke-[url(#logoGrad)] stroke-[1.5px] opacity-40 stroke-round stroke-join" style="stroke-dasharray: 100; stroke-dashoffset: 100; animation: draw-inner 2s cubic-bezier(0.4, 0, 0.2, 1) 0.5s forwards;" d="M18,72 L50,54 L82,72" />
                    
                    <circle cx="50" cy="54" r="4" class="fill-[#ec4899] opacity-0" style="animation: pulse-node 2s infinite ease-in-out 1.5s;" />
                </svg>
                <div class="absolute inset-[15px] bg-[radial-gradient(circle,rgba(139,92,246,0.25)_0%,transparent_75%)] blur-[10px] -z-10 rounded-full animate-[glow-pulse_3s_infinite_alternate] data-[theme=light]:bg-[radial-gradient(circle,rgba(59,130,246,0.15)_0%,transparent_75%)]" data-theme={themeState.theme}></div>
            </div>

            <!-- Brand Typography -->
            <div class="mb-10">
                <h1 class="text-3xl font-black tracking-[0.25em] ml-[0.25em] mb-2 bg-gradient-to-br from-white to-white/60 bg-clip-text text-transparent data-[theme=light]:from-slate-900 data-[theme=light]:to-slate-600" data-theme={themeState.theme}>CIVLY</h1>
                <p class="text-[11px] font-medium uppercase tracking-[0.15em] text-white/40 data-[theme=light]:text-slate-900/50" data-theme={themeState.theme}>Civil Engineering Workspace</p>
            </div>

            <!-- Progress & Status Info -->
            <div class="w-full">
                <div class="w-full h-1 bg-white/10 dark:bg-black/10 rounded-full overflow-hidden mb-3">
                    <div class="h-full bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 rounded-full transition-all duration-150 ease-out shadow-[0_0_10px_rgba(139,92,246,0.5)]" style="width: {progress}%"></div>
                </div>
                <div class="flex justify-between text-[11px] text-white/45 data-[theme=light]:text-slate-900/60" data-theme={themeState.theme}>
                    <span class="font-normal">{statusText}</span>
                    <span class="font-semibold tabular-nums">{progress}%</span>
                </div>
            </div>
        </div>

        <div class="absolute bottom-6 text-[10px] tracking-wider text-white/25 data-[theme=light]:text-slate-900/40 z-10" data-theme={themeState.theme}>
            <span>Powered by Civly Engine v0.1.0</span>
        </div>
    </div>
{/if}

<style>
    @keyframes draw {
        to {
            stroke-dashoffset: 0;
        }
    }

    @keyframes draw-inner {
        to {
            stroke-dashoffset: 0;
        }
    }

    @keyframes pulse-node {
        0%, 100% {
            opacity: 0.3;
            r: 3.5px;
        }
        50% {
            opacity: 1;
            r: 5px;
            fill: #3b82f6;
        }
    }

    @keyframes rotate-cw {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
    }

    @keyframes rotate-ccw {
        from { transform: rotate(360deg); }
        to { transform: rotate(0deg); }
    }

    @keyframes glow-pulse {
        from { opacity: 0.6; transform: scale(0.95); }
        to { opacity: 1; transform: scale(1.05); }
    }
</style>
