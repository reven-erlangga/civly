<script lang="ts">
    import { themeState } from "./stores/theme.svelte";
    import { shouldUseViewTransition } from "$lib/utils/perf";
    import { Sun, Moon } from "@lucide/svelte";

    let { class: className = "" } = $props<{ class?: string }>();

    let canvasElement = $state<HTMLCanvasElement | null>(null);

    // Particle type definition
    interface Particle {
        x: number;
        y: number;
        vx: number;
        vy: number;
        size: number;
        color: string;
        alpha: number;
        life: number;
        maxLife: number;
        decay: number;
    }

    let particles: Particle[] = [];
    let rippleRadius = 0;
    let rippleMaxRadius = 0;
    let rippleActive = false;
    let clickX = 0;
    let clickY = 0;
    let animationFrameId: number;
    let startTime = 0;
    const duration = 900; // Match CSS view transition duration (900ms)

    const colors = {
        light: ["rgba(0, 122, 255, 0.8)", "rgba(52, 199, 89, 0.8)", "rgba(255, 204, 0, 0.8)", "rgba(255, 255, 255, 0.95)", "rgba(100, 210, 255, 0.8)"],
        dark: ["rgba(255, 159, 10, 0.8)", "rgba(255, 69, 58, 0.8)", "rgba(191, 90, 242, 0.8)", "rgba(255, 255, 255, 0.95)", "rgba(255, 55, 95, 0.8)"]
    };

    function initCanvas() {
        if (!canvasElement) return;
        canvasElement.width = window.innerWidth;
        canvasElement.height = window.innerHeight;
    }

    function createSparkle(x: number, y: number, isDarkTheme: boolean) {
        const themeColors = isDarkTheme ? colors.dark : colors.light;
        const color = themeColors[Math.floor(Math.random() * themeColors.length)];
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 3 + 1.2;
        
        return {
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - (Math.random() * 0.8),
            size: Math.random() * 2.5 + 1.2,
            color,
            alpha: 1,
            life: 0,
            maxLife: Math.random() * 30 + 15,
            decay: Math.random() * 0.025 + 0.015
        };
    }

    // Draws a wavy circle (water ripple wave) on the canvas
    function drawWavyCircle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, waveCount: number, waveAmplitude: number, elapsed: number) {
        ctx.beginPath();
        const steps = 180;
        for (let i = 0; i <= steps; i++) {
            const angle = (i / steps) * Math.PI * 2;
            const distortion = Math.sin(angle * waveCount + elapsed * 0.015) * waveAmplitude;
            const currentR = Math.max(0, r + distortion);
            const x = cx + Math.cos(angle) * currentR;
            const y = cy + Math.sin(angle) * currentR;
            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        ctx.closePath();
    }

    function animate() {
        if (!canvasElement) return;
        const ctx = canvasElement.getContext("2d");
        if (!ctx) return;

        ctx.clearRect(0, 0, canvasElement.width, canvasElement.height);

        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // 1. Draw Wavy Liquid Ripple
        if (rippleActive) {
            const easedT = Math.pow(progress, 2.5);
            rippleRadius = easedT * rippleMaxRadius;
            
            ctx.shadowBlur = 30;
            ctx.shadowColor = themeState.theme === "dark" ? "rgba(255, 159, 10, 0.7)" : "rgba(0, 122, 255, 0.6)";

            const waveCount = 10;
            const waveAmplitude = Math.max(2, 18 * (1 - progress));

            // Draw outer glowing wavy ring
            drawWavyCircle(ctx, clickX, clickY, rippleRadius, waveCount, waveAmplitude, elapsed);
            ctx.lineWidth = 7;
            ctx.strokeStyle = themeState.theme === "dark" ? "rgba(255, 159, 10, 0.3)" : "rgba(0, 122, 255, 0.3)";
            ctx.stroke();

            // Draw inner bright wavy line
            drawWavyCircle(ctx, clickX, clickY, rippleRadius - 2, waveCount, waveAmplitude, elapsed);
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
            ctx.stroke();

            ctx.shadowBlur = 0; // reset

            // Spawn particles along the expanding wavy edge
            if (progress < 0.98) {
                const numRingParticles = 2;
                for (let i = 0; i < numRingParticles; i++) {
                    const angle = Math.random() * Math.PI * 2;
                    const distortion = Math.sin(angle * waveCount + elapsed * 0.015) * waveAmplitude;
                    const pr = Math.max(0, rippleRadius + distortion);
                    const px = clickX + Math.cos(angle) * pr;
                    const py = clickY + Math.sin(angle) * pr;
                    const sparkle = createSparkle(px, py, themeState.theme === "dark");
                    
                    sparkle.vx += Math.cos(angle) * 1.2;
                    sparkle.vy += Math.sin(angle) * 1.2;
                    particles.push(sparkle);
                }
            } else {
                rippleActive = false;
            }
        }

        // 2. Draw & Update Sparkle Particles
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.025; // mild gravity
            p.vx *= 0.97; // mild friction
            p.alpha -= p.decay;
            p.life++;

            if (p.alpha <= 0 || p.life >= p.maxLife) {
                particles.splice(i, 1);
                continue;
            }

            // Draw clean glowing circle sparkle
            ctx.save();
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.globalAlpha = p.alpha;
            
            // Add subtle glow to sparkle
            ctx.shadowBlur = 12;
            ctx.shadowColor = p.color;
            
            ctx.fill();
            ctx.restore();
        }

        if (particles.length > 0 || rippleActive) {
            animationFrameId = requestAnimationFrame(animate);
        } else {
            ctx.clearRect(0, 0, canvasElement.width, canvasElement.height);
        }
    }

    async function handleToggle(e: MouseEvent) {
        // Low/medium tiers skip the canvas sparkle + View Transition entirely.
        if (!shouldUseViewTransition()) {
            themeState.toggle();
            return;
        }
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        clickX = e.clientX || (rect.left + rect.width / 2);
        clickY = e.clientY || (rect.top + rect.height / 2);

        // Setup expanding ring
        rippleRadius = 0;
        rippleMaxRadius = Math.max(
            Math.hypot(clickX, clickY),
            Math.hypot(window.innerWidth - clickX, clickY),
            Math.hypot(clickX, window.innerHeight - clickY),
            Math.hypot(window.innerWidth - clickX, window.innerHeight - clickY)
        );
        rippleActive = true;
        startTime = Date.now();

        // Spawn initial burst of particles
        initCanvas();
        particles = [];
        const isDarkTheme = themeState.theme === "dark";
        for (let i = 0; i < 40; i++) {
            particles.push(createSparkle(clickX, clickY, isDarkTheme));
        }

        // Start animating
        cancelAnimationFrame(animationFrameId);
        animationFrameId = requestAnimationFrame(animate);

        // Native View Transition API (Tauri / Chromium Webview2 support)
        if (document.startViewTransition) {
            document.documentElement.style.setProperty("--theme-x", `${clickX}px`);
            document.documentElement.style.setProperty("--theme-y", `${clickY}px`);

            const transition = document.startViewTransition(() => {
                themeState.toggle();
            });

            try {
                await transition.finished;
            } catch (err) {
                // Fail-safe
            }
        } else {
            themeState.toggle();
        }
    }
</script>

<svelte:window onresize={initCanvas} />

<button
    class="w-[38px] h-[38px] flex items-center justify-center text-[var(--text-muted)] rounded-xl transition-all duration-200 bg-transparent border border-transparent outline-none cursor-pointer hover:bg-[var(--bg-card)] hover:text-[var(--accent)] {className}"
    onclick={handleToggle}
    aria-label="Toggle Theme"
>
    {#if themeState.theme === "dark"}
        <Sun size="18" />
    {:else}
        <Moon size="18" />
    {/if}
</button>

<canvas
    bind:this={canvasElement}
    class="fixed inset-0 pointer-events-none z-[999999] w-screen h-screen"
></canvas>
