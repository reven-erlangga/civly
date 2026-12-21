import { describe, it, expect } from "vitest";
import {
    getColumnLabel,
    generateDefaultWorkbook,
    escapeHtml,
    renderHighlights,
    formatTimeDisplay,
    decodeTextContent,
} from "./doc-viewer.util";

describe("doc-viewer.util", () => {
    it("getColumnLabel follows spreadsheet convention", () => {
        expect(getColumnLabel(0)).toBe("A");
        expect(getColumnLabel(25)).toBe("Z");
        expect(getColumnLabel(26)).toBe("AA");
        expect(getColumnLabel(27)).toBe("AB");
    });

    it("generateDefaultWorkbook builds the fallback RAB sheets", async () => {
        const wb = await generateDefaultWorkbook();
        expect(wb.SheetNames).toEqual(["RAB Utama", "Harga Satuan"]);
    });

    it("escapeHtml escapes markup", () => {
        expect(escapeHtml(`<b>"a"&'b'</b>`)).toBe("&lt;b&gt;&quot;a&quot;&amp;&#039;b&#039;&lt;/b&gt;");
    });

    it("renderHighlights returns plain text without highlights", () => {
        expect(renderHighlights({ id: "p1", text: "hello" }, [])).toBe("hello");
    });

    it("renderHighlights wraps highlighted ranges", () => {
        const out = renderHighlights(
            { id: "p1", text: "hello world" },
            [{ id: "h1", paraId: "p1", startOffset: 0, endOffset: 5, color: "yellow" }],
        );
        expect(out).toContain('data-highlight-id="h1"');
        expect(out).toContain("hello");
        expect(out).toContain(" world");
    });

    it("formatTimeDisplay formats seconds and guards bad input", () => {
        expect(formatTimeDisplay(65)).toBe("1:05");
        expect(formatTimeDisplay(0)).toBe("0:00");
        expect(formatTimeDisplay(NaN)).toBe("0:00");
        expect(formatTimeDisplay(Infinity)).toBe("0:00");
    });

    it("decodeTextContent decodes base64 data URLs instead of leaking raw payloads", () => {
        const uri = `data:text/plain;base64,${Buffer.from("isi dokumen QA").toString("base64")}`;
        expect(decodeTextContent(uri)).toBe("isi dokumen QA");
        expect(decodeTextContent("plain text")).toBe("plain text");
        expect(decodeTextContent(undefined)).toBe("");
    });

    it("decodeTextContent decodes percent-encoded data URLs", () => {
        expect(decodeTextContent("data:text/plain,Halo%20Dunia")).toBe("Halo Dunia");
    });
});
