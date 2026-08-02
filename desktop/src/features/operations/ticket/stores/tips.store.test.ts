import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

import { tipsStore } from "./tips.stores";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function mockFetchResponse(body: string, ok = true) {
    mockFetch.mockResolvedValue({
        ok,
        text: () => Promise.resolve(body),
    });
}

function mockFetchError() {
    mockFetch.mockRejectedValue(new Error("Network error"));
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("TipsStore", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        // Reset singleton store state before each test
        tipsStore.htmlContent.set("");
        tipsStore.isLoading.set(true);
    });

    // ── Initial state ────────────────────────────────────────────────────

    describe("initial state", () => {
        it("starts with empty htmlContent", () => {
            expect(get(tipsStore.htmlContent)).toBe("");
        });

        it("starts with isLoading true", () => {
            expect(get(tipsStore.isLoading)).toBe(true);
        });
    });

    // ── loadTips – success path ──────────────────────────────────────────

    describe("loadTips – success", () => {
        it("fetches ticket.md and sets the parsed HTML content", async () => {
            mockFetchResponse("# Hello\nThis is a tip.");
            await tipsStore.loadTips();

            expect(mockFetch).toHaveBeenCalledWith("/assets/tips/ticket.md");
            const html = get(tipsStore.htmlContent);
            expect(html).toContain("<h1>Hello</h1>");
            expect(html).toContain("<p>This is a tip.</p>");
        });

        it("sets isLoading to false after loading", async () => {
            mockFetchResponse("# Done");
            await tipsStore.loadTips();
            expect(get(tipsStore.isLoading)).toBe(false);
        });

        it("sets isLoading to true at the start of loadTips", async () => {
            // Make fetch never settle so we check the sync state before it resolves
            mockFetch.mockImplementation(() => new Promise(() => {}));
            tipsStore.loadTips();
            expect(get(tipsStore.isLoading)).toBe(true);
        });
    });

    // ── loadTips – fetch responds with non-ok status ─────────────────────

    describe("loadTips – HTTP error", () => {
        it("sets error HTML when response is not ok", async () => {
            mockFetchResponse("", false);
            await tipsStore.loadTips();

            expect(get(tipsStore.htmlContent)).toBe("<p>Gagal memuat tips tiket.</p>");
        });

        it("sets isLoading to false after HTTP error", async () => {
            mockFetchResponse("", false);
            await tipsStore.loadTips();
            expect(get(tipsStore.isLoading)).toBe(false);
        });
    });

    // ── loadTips – network error ─────────────────────────────────────────

    describe("loadTips – network error", () => {
        it("sets error HTML when fetch throws", async () => {
            mockFetchError();
            await tipsStore.loadTips();

            expect(get(tipsStore.htmlContent)).toBe("<p>Gagal memuat tips tiket.</p>");
        });

        it("sets isLoading to false after network error", async () => {
            mockFetchError();
            await tipsStore.loadTips();
            expect(get(tipsStore.isLoading)).toBe(false);
        });
    });

    // ── Markdown parsing (tested through loadTips) ───────────────────────

    describe("markdown parsing (via loadTips)", () => {
        it("parses h1 header", async () => {
            mockFetchResponse("# Title");
            await tipsStore.loadTips();
            expect(get(tipsStore.htmlContent)).toBe("<h1>Title</h1>");
        });

        it("parses h2 header", async () => {
            mockFetchResponse("## Subtitle");
            await tipsStore.loadTips();
            expect(get(tipsStore.htmlContent)).toBe("<h2>Subtitle</h2>");
        });

        it("parses h3 header", async () => {
            mockFetchResponse("### Sub-subtitle");
            await tipsStore.loadTips();
            expect(get(tipsStore.htmlContent)).toBe("<h3>Sub-subtitle</h3>");
        });

        it("parses horizontal rule", async () => {
            mockFetchResponse("---");
            await tipsStore.loadTips();
            expect(get(tipsStore.htmlContent)).toBe("<hr />");
        });

        it("parses unordered list items", async () => {
            mockFetchResponse("- item one\n- item two");
            await tipsStore.loadTips();
            const html = get(tipsStore.htmlContent);
            expect(html).toContain("<ul>");
            expect(html).toContain("<li>item one</li>");
            expect(html).toContain("<li>item two</li>");
            expect(html).toContain("</ul>");
        });

        it("parses paragraphs", async () => {
            mockFetchResponse("First paragraph\n\nSecond paragraph");
            await tipsStore.loadTips();
            const html = get(tipsStore.htmlContent);
            expect(html).toContain("<p>First paragraph</p>");
            expect(html).toContain("<p>Second paragraph</p>");
        });

        it("closes list before a header", async () => {
            mockFetchResponse("- list item\n# Header");
            await tipsStore.loadTips();
            const html = get(tipsStore.htmlContent);
            expect(html).toContain("</ul>");
            expect(html).toContain("<h1>");
        });

        it("closes list before a horizontal rule", async () => {
            mockFetchResponse("- item\n---");
            await tipsStore.loadTips();
            const html = get(tipsStore.htmlContent);
            expect(html).toContain("</ul>");
            expect(html).toContain("<hr />");
        });

        it("handles empty input", async () => {
            mockFetchResponse("");
            await tipsStore.loadTips();
            expect(get(tipsStore.htmlContent)).toBe("");
        });

        it("handles whitespace-only input", async () => {
            mockFetchResponse("   \n  \n");
            await tipsStore.loadTips();
            expect(get(tipsStore.htmlContent)).toBe("");
        });

        it("starts a new paragraph after a header", async () => {
            mockFetchResponse("# Header\n\nParagraph after header");
            await tipsStore.loadTips();
            const html = get(tipsStore.htmlContent);
            expect(html).toContain("<h1>Header</h1>");
            expect(html).toContain("<p>Paragraph after header</p>");
        });
    });

    // ── Inline markdown parsing (tested through loadTips) ────────────────

    describe("inline markdown parsing (via loadTips)", () => {
        it("converts **bold** to <strong>", async () => {
            mockFetchResponse("**bold text**");
            await tipsStore.loadTips();
            expect(get(tipsStore.htmlContent)).toContain("<strong>bold text</strong>");
        });

        it("converts *italic* to <em>", async () => {
            mockFetchResponse("*italic text*");
            await tipsStore.loadTips();
            expect(get(tipsStore.htmlContent)).toContain("<em>italic text</em>");
        });

        it("converts `code` to <code>", async () => {
            mockFetchResponse("`code here`");
            await tipsStore.loadTips();
            expect(get(tipsStore.htmlContent)).toContain("<code>code here</code>");
        });

        it("handles mixed inline formatting in a paragraph", async () => {
            mockFetchResponse("**bold** and *italic* and `code`");
            await tipsStore.loadTips();
            const html = get(tipsStore.htmlContent);
            expect(html).toContain("<strong>bold</strong>");
            expect(html).toContain("<em>italic</em>");
            expect(html).toContain("<code>code</code>");
        });

        it("preserves plain text without markdown", async () => {
            mockFetchResponse("plain text");
            await tipsStore.loadTips();
            expect(get(tipsStore.htmlContent)).toContain("plain text");
        });
    });

    // ── Singleton export ─────────────────────────────────────────────────

    describe("singleton export", () => {
        it("exports a TipsStore instance with expected interface", () => {
            expect(tipsStore).toBeDefined();
            expect(tipsStore.htmlContent).toBeDefined();
            expect(tipsStore.isLoading).toBeDefined();
            expect(typeof tipsStore.loadTips).toBe("function");
        });
    });
});
