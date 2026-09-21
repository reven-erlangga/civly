import { describe, it, expect } from "vitest";
import { getStatusClass, formatDate, formatSize } from "./backup-format.util";

describe("backup-format.util", () => {
    it("getStatusClass maps statuses to badge classes", () => {
        expect(getStatusClass("success")).toBe("badge-success");
        expect(getStatusClass("failed")).toBe("badge-danger");
        expect(getStatusClass("restored")).toBe("badge-warning");
        expect(getStatusClass("other")).toBe("");
    });

    it("formatDate handles null and formats id-ID", () => {
        expect(formatDate(null)).toBe("-");
        expect(formatDate("2026-08-29T10:00:00")).toMatch(/2026/);
    });

    it("formatSize scales units", () => {
        expect(formatSize(0)).toBe("0 B");
        expect(formatSize(512)).toBe("512 B");
        expect(formatSize(2048)).toBe("2.0 KB");
        expect(formatSize(5 * 1024 * 1024)).toBe("5.0 MB");
    });
});
