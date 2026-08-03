import { z } from "zod";

const validDate = z
    .string()
    .optional()
    .or(z.literal(""))
    .refine((val) => !val || !Number.isNaN(Date.parse(val)), {
        message: "Format tanggal tidak valid.",
    });

export const bannerFormSchema = z.object({
    id: z.string().optional(),
    title: z
        .string()
        .min(2, "Judul banner minimal 2 karakter.")
        .max(120, "Judul banner maksimal 120 karakter."),
    content: z
        .string()
        .min(2, "Konten banner minimal 2 karakter.")
        .max(2000, "Konten banner maksimal 2000 karakter."),
    isActive: z.boolean(),
    meta: z
        .string()
        .optional()
        .or(z.literal(""))
        .refine((val) => {
            if (!val) return true;
            try {
                const parsed = JSON.parse(val);
                return parsed !== null && typeof parsed === "object" && !Array.isArray(parsed);
            } catch {
                return false;
            }
        }, {
            message: "Meta harus berupa JSON object yang valid (contoh: {\"showOnce\": true}).",
        }),
    startAt: validDate,
    endAt: validDate,
}).refine((data) => {
    if (data.startAt && data.endAt) {
        return Date.parse(data.endAt) >= Date.parse(data.startAt);
    }
    return true;
}, {
    message: "Tanggal selesai harus setelah atau sama dengan tanggal mulai.",
    path: ["endAt"],
});

export type BannerFormValues = z.infer<typeof bannerFormSchema>;
