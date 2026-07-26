import { z } from "zod";

export const eventFormSchema = z.object({
    id: z.string().optional(),
    title: z.string().min(2, "Judul event minimal 2 karakter.").max(150, "Judul event maksimal 150 karakter."),
    description: z.string().max(500, "Deskripsi maksimal 500 karakter.").optional().or(z.literal("")),
    eventDate: z.string().min(1, "Tanggal dan waktu event wajib diisi."),
    projectId: z.string().optional(),
});

export type EventFormValues = z.infer<typeof eventFormSchema>;
