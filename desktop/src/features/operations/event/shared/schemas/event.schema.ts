import { z } from "zod";
import { t } from "$lib/utils/i18n";

export const eventFormSchema = z.object({
    id: z.string().optional(),
    title: z.string().min(2, t('event.titleMin')).max(150, t('event.titleMax')),
    description: z.string().max(500, t('event.descriptionMax')).optional().or(z.literal("")),
    eventDate: z.string().min(1, t('event.dateRequired')),
    projectId: z.string().optional(),
});

export type EventFormValues = z.infer<typeof eventFormSchema>;
