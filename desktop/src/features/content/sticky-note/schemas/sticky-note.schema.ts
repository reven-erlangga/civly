import { z } from "zod";

export const stickyNoteFormSchema = z.object({
    title: z
        .string()
        .min(2, "Judul catatan minimal 2 karakter.")
        .max(100, "Judul catatan maksimal 100 karakter."),
    content: z
        .string()
        .min(1, "Konten catatan tidak boleh kosong."),
    color: z
        .string()
        .optional()
        .default("#ffeef8")
});

export type StickyNoteFormValues = z.infer<typeof stickyNoteFormSchema>;
