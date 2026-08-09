import type { SplashStep } from "../types/splash.type";

/**
 * Historical status labels for the splash progress bar.
 *
 * NOTE: The splash now drives its progress from real init work via
 * `bootstrap.service.ts` (`runBootstrap`). This list is kept as a reference of
 * the boot stages; the runtime labels come from `buildBootstrapTasks()`.
 */
export const splashSteps: SplashStep[] = [
    { limit: 25, text: "Memuat data perusahaan lokal..." },
    { limit: 50, text: "Memuat data pengadaan lokal..." },
    { limit: 75, text: "Menyinkronkan data proyek..." },
    { limit: 95, text: "Mempersiapkan workspace..." },
    { limit: 100, text: "Selamat datang di Civly!" }
];
