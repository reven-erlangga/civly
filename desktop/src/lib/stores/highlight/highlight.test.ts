import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";

interface Highlight {
    id: string;
    projectId: string;
    fileName: string;
    paraId: string;
    startOffset: number;
    endOffset: number;
    text: string;
    color: string;
    comment?: string;
    audioUrl?: string;
    audioDuration?: number;
    audioTranscript?: string;
    createdAt: string;
}

class HighlightStoreTest {
    highlights: Highlight[] = [];

    constructor(storedHighlights?: string | null) {
        if (storedHighlights !== undefined && storedHighlights !== null) {
            try {
                this.highlights = JSON.parse(storedHighlights);
            } catch (e) {
                console.error("Failed to parse highlights", e);
            }
        }
    }

    private save() {}

    addHighlight(h: Omit<Highlight, "id" | "createdAt">) {
        const newHighlight: Highlight = {
            ...h,
            id: `hl-${Math.random().toString(36).substr(2, 9)}`,
            createdAt: new Date().toISOString(),
        };
        this.highlights.push(newHighlight);
        this.save();
        return newHighlight;
    }

    updateComment(id: string, comment: string) {
        const index = this.highlights.findIndex(h => h.id === id);
        if (index !== -1) {
            this.highlights[index].comment = comment;
            this.save();
        }
    }

    removeHighlight(id: string) {
        this.highlights = this.highlights.filter(h => h.id !== id);
        this.save();
    }

    getHighlights(projectId: string, fileName: string) {
        return this.highlights.filter(h => h.projectId === projectId && h.fileName === fileName);
    }
}

function makeHighlight(overrides?: Partial<Omit<Highlight, "id" | "createdAt">>): Omit<Highlight, "id" | "createdAt"> {
    return {
        projectId: "PR-001",
        fileName: "doc.pdf",
        paraId: "p1",
        startOffset: 0,
        endOffset: 10,
        text: "highlighted text",
        color: "#FFFF00",
        ...overrides,
    };
}

describe("HighlightStore", () => {
    let state: HighlightStoreTest;

    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-07-15T12:00:00Z"));
        state = new HighlightStoreTest();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    describe("constructor", () => {
        it("initializes with empty highlights", () => {
            expect(state.highlights).toEqual([]);
        });

        it("loads highlights from stored JSON", () => {
            const stored = JSON.stringify([
                { id: "hl-abc", projectId: "PR-001", fileName: "doc.pdf", paraId: "p1", startOffset: 0, endOffset: 5, text: "test", color: "#FF0000", createdAt: "2026-01-01" },
            ]);
            state = new HighlightStoreTest(stored);
            expect(state.highlights).toHaveLength(1);
            expect(state.highlights[0].id).toBe("hl-abc");
        });

        it("handles invalid stored JSON gracefully", () => {
            const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
            state = new HighlightStoreTest("not valid json");
            expect(state.highlights).toEqual([]);
            expect(errorSpy).toHaveBeenCalled();
            errorSpy.mockRestore();
        });

        it("handles null stored highlights", () => {
            state = new HighlightStoreTest(null);
            expect(state.highlights).toEqual([]);
        });
    });

    describe("addHighlight", () => {
        it("adds a highlight and returns it with id and createdAt", () => {
            // Mock Math.random for predictable id
            vi.spyOn(Math, "random").mockReturnValue(0.123456789);
            const result = state.addHighlight(makeHighlight());

            expect(result.id).toBe("hl-4fzzzxjyl");
            expect(result.createdAt).toBe("2026-07-15T12:00:00.000Z");
            expect(result.projectId).toBe("PR-001");
            expect(state.highlights).toHaveLength(1);
        });

        it("adds highlight with optional fields", () => {
            vi.spyOn(Math, "random").mockReturnValue(0.987654321);
            const result = state.addHighlight(makeHighlight({
                comment: "My comment",
                audioUrl: "audio.mp3",
                audioDuration: 30.5,
                audioTranscript: "Transcript text",
            }));

            expect(result.comment).toBe("My comment");
            expect(result.audioUrl).toBe("audio.mp3");
            expect(result.audioDuration).toBe(30.5);
            expect(result.audioTranscript).toBe("Transcript text");
        });

        it("persists highlight in the array", () => {
            state.addHighlight(makeHighlight({ projectId: "PR-001", fileName: "doc.pdf" }));
            state.addHighlight(makeHighlight({ projectId: "PR-002", fileName: "report.pdf" }));

            expect(state.highlights).toHaveLength(2);
        });

        it("generates unique ids for consecutive additions", () => {
            const mockRand = vi.spyOn(Math, "random");
            mockRand.mockReturnValueOnce(0.1);
            mockRand.mockReturnValueOnce(0.2);

            const h1 = state.addHighlight(makeHighlight());
            const h2 = state.addHighlight(makeHighlight());

            expect(h1.id).not.toBe(h2.id);
        });
    });

    describe("updateComment", () => {
        it("updates comment on existing highlight", () => {
            vi.spyOn(Math, "random").mockReturnValue(0.5);
            const h = state.addHighlight(makeHighlight());

            state.updateComment(h.id, "Updated comment");
            expect(state.highlights[0].comment).toBe("Updated comment");
        });

        it("does nothing for non-existent highlight id", () => {
            state.addHighlight(makeHighlight());
            state.updateComment("non-existent-id", "New comment");
            expect(state.highlights[0].comment).toBeUndefined();
        });

        it("replaces existing comment", () => {
            vi.spyOn(Math, "random").mockReturnValue(0.5);
            const h = state.addHighlight(makeHighlight({ comment: "Old comment" }));

            state.updateComment(h.id, "New comment");
            expect(state.highlights[0].comment).toBe("New comment");
        });

        it("can set comment to empty string", () => {
            vi.spyOn(Math, "random").mockReturnValue(0.5);
            const h = state.addHighlight(makeHighlight({ comment: "Old" }));

            state.updateComment(h.id, "");
            expect(state.highlights[0].comment).toBe("");
        });

        it("does not affect other highlights", () => {
            vi.spyOn(Math, "random").mockReturnValue(0.3);
            const h1 = state.addHighlight(makeHighlight());
            const h2 = state.addHighlight(makeHighlight({ projectId: "PR-002" }));

            state.updateComment(h1.id, "Only h1");
            expect(state.highlights[0].comment).toBe("Only h1");
            expect(state.highlights[1].comment).toBeUndefined();
        });
    });

    describe("removeHighlight", () => {
        it("removes existing highlight by id", () => {
            vi.spyOn(Math, "random").mockReturnValueOnce(0.1).mockReturnValueOnce(0.2);
            state.addHighlight(makeHighlight());
            state.addHighlight(makeHighlight());

            expect(state.highlights).toHaveLength(2);
            state.removeHighlight(state.highlights[0].id);
            expect(state.highlights).toHaveLength(1);
        });

        it("does nothing for non-existent id", () => {
            state.addHighlight(makeHighlight());
            state.removeHighlight("non-existent");
            expect(state.highlights).toHaveLength(1);
        });

        it("removes only the specified highlight", () => {
            vi.spyOn(Math, "random").mockReturnValueOnce(0.1).mockReturnValueOnce(0.2).mockReturnValueOnce(0.3);
            state.addHighlight(makeHighlight({ projectId: "PR-001" }));
            state.addHighlight(makeHighlight({ projectId: "PR-002" }));
            state.addHighlight(makeHighlight({ projectId: "PR-003" }));

            const idToRemove = state.highlights[1].id;
            state.removeHighlight(idToRemove);

            expect(state.highlights).toHaveLength(2);
            expect(state.highlights.find(h => h.id === idToRemove)).toBeUndefined();
        });

        it("removes from empty array without error", () => {
            expect(() => state.removeHighlight("any-id")).not.toThrow();
        });
    });

    describe("getHighlights", () => {
        beforeEach(() => {
            vi.spyOn(Math, "random").mockReturnValue(0.5);
            state.addHighlight(makeHighlight({ projectId: "PR-001", fileName: "doc.pdf", text: "first" }));
            state.addHighlight(makeHighlight({ projectId: "PR-001", fileName: "report.pdf", text: "second" }));
            state.addHighlight(makeHighlight({ projectId: "PR-002", fileName: "doc.pdf", text: "third" }));
        });

        it("returns highlights matching both projectId and fileName", () => {
            const results = state.getHighlights("PR-001", "doc.pdf");
            expect(results).toHaveLength(1);
            expect(results[0].text).toBe("first");
        });

        it("returns empty array when no highlights match", () => {
            const results = state.getHighlights("PR-999", "nonexistent.pdf");
            expect(results).toEqual([]);
        });

        it("filters by projectId only when fileName matches", () => {
            const results = state.getHighlights("PR-001", "report.pdf");
            expect(results).toHaveLength(1);
            expect(results[0].text).toBe("second");
        });

        it("returns empty for projectId with no matching fileName", () => {
            const results = state.getHighlights("PR-001", "nonexistent.pdf");
            expect(results).toEqual([]);
        });

        it("returns only matching project, not other projects with same filename", () => {
            const results = state.getHighlights("PR-002", "doc.pdf");
            expect(results).toHaveLength(1);
            expect(results[0].text).toBe("third");
        });

        it("returns empty for empty highlights array", () => {
            state = new HighlightStoreTest();
            expect(state.getHighlights("PR-001", "doc.pdf")).toEqual([]);
        });

        it("handles empty string projectId", () => {
            expect(state.getHighlights("", "doc.pdf")).toEqual([]);
        });

        it("handles empty string fileName", () => {
            expect(state.getHighlights("PR-001", "")).toEqual([]);
        });
    });
});
