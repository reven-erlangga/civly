import { z } from "zod";

export const milestoneFormSchema = z.object({
    id: z.string().optional(),
    name: z.string().min(2, "Nama task minimal 2 karakter.").max(200, "Nama task maksimal 200 karakter."),
    description: z.string().max(500, "Deskripsi maksimal 500 karakter.").optional().or(z.literal("")),
    targetDate: z.string().optional().or(z.literal("")),
    targetTime: z.string().optional().or(z.literal("")),
});

export type MilestoneFormValues = z.infer<typeof milestoneFormSchema>;
