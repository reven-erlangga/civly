import { describe, it, expect, beforeEach } from "vitest";
import { projectsState, type Project } from "$lib/stores/projects/projects.svelte";
import { toggleTaskLocal, deleteTaskLocal, upsertMilestoneLocal } from "./procurement-tasks.stores";
import { upsertAssetLocal, deleteAssetLocal } from "./procurement-assets.stores";
import { submitEventLocal, deleteEventLocal } from "./procurement-events.stores";
import { uploadFilesLocal, deleteFileLocal } from "./procurement-documents.stores";

function seedProject(): Project {
    projectsState.projects = [{
        id: "p1",
        name: "Proyek Tes",
        companyId: "c1",
        company: "PT Tes",
        description: "",
        status: "In Progress",
        priority: "Medium",
        dueDate: "-",
        budget: "Rp 0",
        manager: { name: "-", avatar: "", role: "-", email: "", phone: "", nip: "", department: "" },
        tasks: [{ id: "t1", name: "Tugas 1", completed: false }],
        assets: [],
        files: [],
        activities: [],
        events: [{ id: "e1", title: "Event 1", day: 1, month: 1, year: 2026 }],
    }];
    return projectsState.projects[0];
}

describe("procurement local stores", () => {
    beforeEach(() => {
        projectsState.projects = [];
        localStorage.clear();
    });

    it("toggleTaskLocal flips completion and returns false without project", async () => {
        seedProject();
        expect(await toggleTaskLocal("p1", "t1")).toBe(true);
        expect(projectsState.projects[0].tasks[0].completed).toBe(true);
        expect(await toggleTaskLocal("missing", "t1")).toBe(false);
        expect(await toggleTaskLocal(null, "t1")).toBe(false);
    });

    it("deleteTaskLocal removes the task", async () => {
        seedProject();
        expect(await deleteTaskLocal("p1", "t1")).toBe(true);
        expect(projectsState.projects[0].tasks).toHaveLength(0);
        expect(await deleteTaskLocal("p1", "nope")).toBe(false);
    });

    it("upsertMilestoneLocal adds and edits tasks", async () => {
        seedProject();
        expect(await upsertMilestoneLocal("p1", { name: "Baru" }, null)).toBe(true);
        expect(projectsState.projects[0].tasks).toHaveLength(2);
        const id = projectsState.projects[0].tasks[1].id;
        expect(await upsertMilestoneLocal("p1", { name: "Ubah" }, id)).toBe(true);
        expect(projectsState.projects[0].tasks[1].name).toBe("Ubah");
        expect(await upsertMilestoneLocal("missing", { name: "X" }, null)).toBe(false);
    });

    it("upsertAssetLocal and deleteAssetLocal manage the array", async () => {
        const afterAdd = await upsertAssetLocal("p1", [], { assetName: "Laptop" }, null);
        expect(afterAdd).toHaveLength(1);
        const id = afterAdd[0].id;
        const afterEdit = await upsertAssetLocal("p1", afterAdd, { assetName: "PC" }, id);
        expect(afterEdit[0].assetName).toBe("PC");
        expect(await deleteAssetLocal("p1", afterEdit, id)).toHaveLength(0);
    });

    it("submitEventLocal and deleteEventLocal manage events", async () => {
        seedProject();
        expect(await submitEventLocal("p1",
            { title: "Rapat", dateStr: "2026-09-01", time: "10:00", desc: "", location: "" }, null)).toBe(true);
        expect(projectsState.projects[0].events).toHaveLength(2);
        const id = projectsState.projects[0].events![1]!.id;
        expect(await deleteEventLocal("p1", id)).toBe(true);
        expect(projectsState.projects[0].events).toHaveLength(1);
        expect(await submitEventLocal(null,
            { title: "X", dateStr: "2026-09-01", time: "10:00", desc: "", location: "" }, null)).toBe(false);
    });

    it("uploadFilesLocal stores file content and deleteFileLocal removes it", async () => {
        seedProject();
        const file = new File(["hello"], "doc.pdf", { type: "application/pdf" });
        expect(await uploadFilesLocal("p1", [file])).toBe(1);
        const stored = projectsState.projects[0].files;
        expect(stored).toHaveLength(1);
        expect(stored[0].name).toBe("doc.pdf");
        expect(stored[0].content).toMatch(/^data:/);
        expect(await deleteFileLocal("p1", "doc.pdf")).toBe(true);
        expect(projectsState.projects[0].files).toHaveLength(0);
        expect(await uploadFilesLocal(null, [file])).toBe(0);
    });
});
