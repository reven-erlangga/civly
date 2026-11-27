import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

const { mockFetchProcurements, mockFetchDocuments, mockSync, mockProjectsState, mockResolveServerUrl } =
    vi.hoisted(() => ({
        mockFetchProcurements: vi.fn(),
        mockFetchDocuments: vi.fn(),
        mockSync: {
            kv: new Map<string, string>(),
            getLocalPreference: null as any,
            saveLocalOnly: null as any,
        },
        mockProjectsState: { projects: [] as any[] },
        mockResolveServerUrl: vi.fn(() => "http://srv:8000"),
    }));

mockSync.getLocalPreference = vi.fn(async (key: string) => mockSync.kv.get(key) ?? null);
mockSync.saveLocalOnly = vi.fn(async (key: string, value: string) => {
    mockSync.kv.set(key, value);
});

vi.mock("../../features/management/procurement/shared/services/procurement-repository.service", () => ({
    fetchProcurements: (...args: unknown[]) => mockFetchProcurements(...args),
}));
vi.mock("../../features/management/procurement/shared/services/document.service", () => ({
    fetchDocuments: (...args: unknown[]) => mockFetchDocuments(...args),
}));
vi.mock("../../shared/utils/sync.util", () => mockSync);
vi.mock("$lib/stores/projects/projects.svelte", () => ({ projectsState: mockProjectsState }));
vi.mock("@shared/utils/server-url.util", () => ({
    resolveServerUrl: () => mockResolveServerUrl(),
}));

import { folders, docsByFolder, loading, error, load, saveDocument } from "./files.stores";

describe("files.stores", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockSync.kv.clear();
        mockProjectsState.projects = [];
        folders.set([]);
        docsByFolder.set({});
        error.set("");
    });

    it("load merges remote documents with in-memory local files and the others folder", async () => {
        mockFetchProcurements.mockResolvedValue([{ id: "p1", name: "Pengadaan A" }]);
        mockFetchDocuments.mockResolvedValue([
            { id: "d1", procurementId: "p1", url: "http://r/remote.pdf", documentName: "remote.pdf" },
        ]);
        mockProjectsState.projects = [
            { id: "p1", files: [{ name: "local.pdf", size: "1.0 MB", type: "PDF" }] },
        ];

        await load();

        expect(get(loading)).toBe(false);
        expect(get(error)).toBe("");
        const folderList = get(folders);
        expect(folderList.map((f) => f.id)).toEqual(["p1", "others"]);

        const p1Docs = get(docsByFolder)["p1"];
        expect(p1Docs.map((d) => d.documentName).sort()).toEqual(["local.pdf", "remote.pdf"]);
        expect(get(docsByFolder)["others"]).toEqual([]);
        // docCount reflects merged documents
        expect(folderList.find((f) => f.id === "p1")?.docCount).toBe(2);
    });

    it("load survives a failing repository (offline safe)", async () => {
        mockFetchProcurements.mockRejectedValue(new Error("boom"));

        await load();

        expect(get(loading)).toBe(false);
        expect(get(folders).map((f) => f.id)).toEqual(["others"]);
    });

    it("saveDocument persists the file to the local others folder and reloads", async () => {
        mockFetchProcurements.mockResolvedValue([]);
        const file = new File(["hello"], "notes.txt", { type: "text/plain" });

        await saveDocument(file, "catatan penting ");

        expect(mockSync.saveLocalOnly).toHaveBeenCalled();
        const [key, raw] = mockSync.saveLocalOnly.mock.calls[0];
        expect(key).toBe("docs_others");
        const stored = JSON.parse(raw as string);
        expect(stored).toHaveLength(1);
        expect(stored[0].name).toBe("notes.txt");
        expect(stored[0].notes).toBe("catatan penting");
        expect(stored[0].url).toMatch(/^data:/);
        // reload() ran and exposed the stored doc in the others folder
        expect(get(docsByFolder)["others"]![0].documentName).toBe("notes.txt");
    });
});
