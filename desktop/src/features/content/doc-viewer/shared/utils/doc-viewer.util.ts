import type * as XLSXType from "xlsx";
import { t } from "$lib/utils/i18n";

/** Pure helpers for the document viewer pages (no state). */

/** Spreadsheet column label: 0 → "A", 25 → "Z", 26 → "AA". */
export function getColumnLabel(index: number): string {
    let label = "", temp = index;
    while (temp >= 0) { label = String.fromCharCode((temp % 26) + 65) + label; temp = Math.floor(temp / 26) - 1; }
    return label;
}

/** Fallback RAB workbook shown when a file has no readable content. */
export async function generateDefaultWorkbook(): Promise<XLSXType.WorkBook> {
    // Loaded on demand so `xlsx` (~860 KB) stays out of the startup bundle.
    const XLSX = await import("xlsx");
    const wb = XLSX.utils.book_new();
    const rabData = [["No","Uraian Pekerjaan","Satuan","Volume","Harga Satuan (Rp)",t('docViewer.totalAmount')],[1,"Pekerjaan Persiapan & Mobilisasi","Ls",1,150000000,150000000],[2,"Galian Tanah Keras","M3",1240,45000,55800000],[3,"Beton Mutu Tinggi K-350","M3",850,1450000,1232500000],[4,"Baja Tulangan U-40","Kg",45000,14800,666000000],["","Sub Total","","","",2104300000]];
    const ws1 = XLSX.utils.aoa_to_sheet(rabData); XLSX.utils.book_append_sheet(wb, ws1, "RAB Utama");
    const hargaData = [["No","Bahan/Upah","Satuan","Harga Dasar (Rp)","Keterangan"],[1,"Semen Portland","Zak",72000,"SNI"],[2,"Pasir Beton","M3",280000,"Lokal"],[3,"Batu Pecah 2/3","M3",310000,"Penyedia A"],[4,"Baja Tulangan","Kg",13500,"Pabrikan"],[5,"Pekerja","Org/Hari",120000,"Uang Harian"],[6,"Tukang Besi","Org/Hari",150000,"Sertifikasi"]];
    const ws2 = XLSX.utils.aoa_to_sheet(hargaData); XLSX.utils.book_append_sheet(wb, ws2, "Harga Satuan");
    return wb;
}

/** Escape raw text for HTML injection. */
export function escapeHtml(text: string): string {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

/** Render a doc block with its highlights applied. */
export function renderHighlights(block: { id: string; text: string }, highlights: any[]): string {
    const bh = highlights
        .filter((h: any) => h.paraId === block.id)
        .sort((a: any, b: any) => a.startOffset - b.startOffset);
    if (bh.length === 0) return block.text;
    let r = "",
        li = 0;
    for (const h of bh) {
        if (h.startOffset >= li && h.startOffset < block.text.length) {
            r += escapeHtml(block.text.substring(li, h.startOffset));
            const ht = block.text.substring(
                h.startOffset,
                Math.min(h.endOffset, block.text.length),
            );
            const commentAttr = h.comment
                ? ` data-comment-id="${h.id}"`
                : "";
            r += `<span class="doc-highlight hl-${h.color || "yellow"}" data-highlight-id="${h.id}"${commentAttr}>${escapeHtml(ht)}</span>`;
            li = Math.min(h.endOffset, block.text.length);
        }
    }
    if (li < block.text.length) r += escapeHtml(block.text.substring(li));
    return r;
}

/** Seconds → "m:ss" display. */
export function formatTimeDisplay(seconds: number): string {
    if (isNaN(seconds) || !isFinite(seconds)) return "0:00";
    return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

/**
 * Resolve the displayable text for a text-like document. Local uploads store
 * their bytes as a `data:` URL, which must be decoded instead of rendering the
 * raw `data:text/plain;base64,...` payload.
 */
export function decodeTextContent(source: string | undefined | null): string {
    const value = source || "";
    const match = /^data:([^,]*?),(.*)$/s.exec(value);
    if (!match) return value;
    const meta = match[1];
    const payload = match[2];
    try {
        if (/(?:^|;)base64(?:;|$)/i.test(meta)) {
            const binary = atob(payload.replace(/\s/g, ""));
            const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
            const charsetMatch = /charset=([^;]+)/i.exec(meta);
            const charset = charsetMatch?.[1]?.trim() || "utf-8";
            return new TextDecoder(charset).decode(bytes);
        }
        return decodeURIComponent(payload);
    } catch {
        return value;
    }
}
