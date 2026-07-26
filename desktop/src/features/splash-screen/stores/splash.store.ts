import { writable } from "svelte/store";
import type { Readable } from "svelte/store";

/**
 * Detects the device performance tier.
 * Returns "low" for low‑spec devices (<=2GB memory or <=2 CPU cores)
 * and "high" otherwise.
 */
export function detectPerformance(): "low" | "high" {
    // deviceMemory is in GB, hardwareConcurrency is number of logical processors.
    const memory = (navigator as any).deviceMemory as number | undefined; // may be undefined
    const cores = navigator.hardwareConcurrency;
    if ((memory !== undefined && memory <= 2) || (cores !== undefined && cores <= 2)) {
        return "low";
    }
    return "high";
}

export function createSplashStore() {
    const progress = writable(0);
    const statusText = writable("Memulai aplikasi...");
    const isComplete = writable(false);
    const performanceLevel = writable<"low" | "high">("high");

    // Initialise performance level immediately.
    performanceLevel.set(detectPerformance());

    return {
        progress,
        statusText,
        isComplete,
        performanceLevel,
    };
}

export type SplashStore = ReturnType<typeof createSplashStore>;
