import type { SplashStep } from "../types/splash.type";

export const splashSteps: SplashStep[] = [
    { limit: 25, text: "Menginisialisasi modul inti..." },
    { limit: 50, text: "Menghubungkan ke server Civly..." },
    { limit: 75, text: "Sinkronisasi basis data proyek..." },
    { limit: 95, text: "Mempersiapkan workspace..." },
    { limit: 100, text: "Selamat datang di Civly!" }
];
