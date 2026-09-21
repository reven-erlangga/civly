import { describe, it, expect } from "vitest";
import {
    withTimeout,
    parseSizeToBytes,
    docLabel,
    fileExt,
    mergeDocs,
    fileToBase64,
} from "./files.utils";

describe("files.utils", () => {
    it("withTimeout resolves fast promises and rejects slow ones", async () => {
        await expect(withTimeout(Promise.resolve(1), 1000, "x")).resolves.toBe(1);
        await expect(withTimeout(new Promise(() => {}), 10, "slow")).rejects.toThrow("Timed out waiting for slow");
    });

    it("parseSizeToBytes parses display strings", () => {
        expect(parseSizeToBytes("10.5 MB")).toBe(10.5 * 1024 * 1024);
        expect(parseSizeToBytes("200 KB")).toBe(200 * 1024);
        expect(parseSizeToBytes("1 GB")).toBe(1024 * 1024 * 1024);
        expect(parseSizeToBytes("512")).toBeUndefined();
        expect(parseSizeToBytes("abc")).toBeUndefined();
    });

    it("docLabel prefers name, then URL tail, then fallback", () => {
        expect(docLabel({ documentName: "a.pdf", url: "http://x/b.pdf" } as any)).toBe("a.pdf");
        expect(docLabel({ url: "http://x/b.pdf" } as any)).toBe("b.pdf");
        expect(docLabel({} as any)).toBe("Document");
    });

    it("fileExt uppercases the extension", () => {
        expect(fileExt("a.pdf")).toBe("PDF");
        expect(fileExt("noext")).toBe("DOC");
    });

    it("mergeDocs dedupes by name with remote winning", () => {
        const remote = [{ documentName: "a.pdf", url: "r" } as any];
        const local = [{ documentName: "a.pdf", url: "l" } as any, { documentName: "b.pdf", url: "l2" } as any];
        const merged = mergeDocs(remote, local);
        expect(merged).toHaveLength(2);
        expect(merged.find((d) => d.documentName === "a.pdf")?.url).toBe("r");
    });

    it("fileToBase64 reads a file as data URL", async () => {
        const out = await fileToBase64(new File(["hi"], "a.txt", { type: "text/plain" }));
        expect(out).toMatch(/^data:text\/plain;base64,/);
    });
});
