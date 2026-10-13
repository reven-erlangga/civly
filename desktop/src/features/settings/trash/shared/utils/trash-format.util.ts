import { Box, Calendar, FileText } from "@lucide/svelte";
import { t } from "$lib/utils/i18n";

/** Pure view helpers for the trash list (no state). */

/** Icon component for a trash item type. */
export function typeIcon(type: string) {
    if (type === 'procurement' || type === 'project' || type === 'banner') return Box;
    if (type === 'event') return Calendar;
    return FileText;
}

/** Human label for a trash item type. */
export function typeLabel(type: string): string {
    if (type === 'procurement') return t('trash.asset');
    if (type === 'project') return "Pengadaan";
    if (type === 'banner') return "Banner";
    return t('trash.file');
}
