import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

interface Task {
    id: string;
    name: string;
    completed: boolean;
    description?: string;
    targetDate?: string;
}

interface ProjectFile {
    name: string;
    size: string;
    type: string;
    uploadedAt: string;
    content?: string;
    ocrText?: string;
}

interface Activity {
    id: string;
    date: string;
    title: string;
    description: string;
    user: string;
    type: "info" | "success" | "warning" | "error";
}

interface Manager {
    name: string;
    avatar: string;
    role: string;
    email: string;
    phone: string;
    nip: string;
    department: string;
}

interface Project {
    id: string;
    name: string;
    companyId: string;
    company: string;
    description: string;
    status: "In Progress" | "Planning" | "Completed" | "On Hold";
    priority: "High" | "Medium" | "Low";
    dueDate: string;
    budget: string;
    manager: Manager;
    tasks: Task[];
    assets: string[];
    files: ProjectFile[];
    activities: Activity[];
    events?: any[];
}

class ProjectsStateTest {
    projects: Project[] = [];

    addFile(projectId: string, file: ProjectFile) {
        const proj = this.projects.find(p => p.id === projectId);
        if (proj) {
            proj.files.push(file);
            this.projects = [...this.projects];
        }
    }

    addActivity(projectId: string, title: string, description: string, user: string, type: "info" | "success" | "warning" | "error") {
        const proj = this.projects.find(p => p.id === projectId);
        if (proj) {
            proj.activities.unshift({
                id: `ACT-${Date.now()}`,
                date: new Date().toISOString().split('T')[0],
                title,
                description,
                user,
                type
            });
            this.projects = [...this.projects];
        }
    }
}

function makeProject(overrides?: Partial<Project>): Project {
    return {
        id: "PR-001",
        name: "Test Project",
        companyId: "COM-001",
        company: "PT. Test",
        description: "A test project",
        status: "In Progress",
        priority: "High",
        dueDate: "2026-12-31",
        budget: "Rp 1.000.000.000",
        manager: {
            name: "John Doe",
            avatar: "avatar.png",
            role: "PPK",
            email: "john@test.id",
            phone: "+62 811-1111",
            nip: "19800101 200801 1 001",
            department: "Test Dept",
        },
        tasks: [{ id: "T-001", name: "Task 1", completed: false }],
        assets: ["Asset 1"],
        files: [{ name: "doc.pdf", size: "1 MB", type: "PDF", uploadedAt: "2026-01-01" }],
        activities: [{ id: "ACT-001", date: "2026-01-01", title: "Started", description: "Project started", user: "John", type: "info" }],
        ...overrides,
    };
}

describe("ProjectsState", () => {
    let state: ProjectsStateTest;

    beforeEach(() => {
        vi.useFakeTimers();
        state = new ProjectsStateTest();
        state.projects = [makeProject(), makeProject({ id: "PR-002", name: "Second Project" })];
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    describe("addFile", () => {
        it("adds a file to an existing project", () => {
            const file: ProjectFile = {
                name: "new_file.pdf",
                size: "2 MB",
                type: "PDF",
                uploadedAt: "2026-06-15",
            };
            state.addFile("PR-001", file);

            expect(state.projects[0].files).toHaveLength(2);
            expect(state.projects[0].files[1].name).toBe("new_file.pdf");
        });

        it("does not add file to non-existent project", () => {
            const file: ProjectFile = { name: "orphan.pdf", size: "1 KB", type: "PDF", uploadedAt: "2026-01-01" };
            state.addFile("NONEXISTENT", file);

            expect(state.projects[0].files).toHaveLength(1);
            expect(state.projects[1].files).toHaveLength(1);
        });

        it("does not mutate other projects when adding file", () => {
            const file: ProjectFile = { name: "only_pr2.pdf", size: "1 KB", type: "PDF", uploadedAt: "2026-01-01" };
            state.addFile("PR-002", file);

            expect(state.projects[0].files).toHaveLength(1);
            expect(state.projects[1].files).toHaveLength(2);
        });

        it("preserves existing files when adding new one", () => {
            const file: ProjectFile = { name: "extra.pdf", size: "3 MB", type: "PDF", uploadedAt: "2026-07-01" };
            state.addFile("PR-001", file);

            expect(state.projects[0].files[0].name).toBe("doc.pdf");
            expect(state.projects[0].files[1].name).toBe("extra.pdf");
        });

        it("handles file with all optional fields", () => {
            const file: ProjectFile = {
                name: "full.pdf",
                size: "5 MB",
                type: "PDF",
                uploadedAt: "2026-08-01",
                content: "base64content",
                ocrText: "OCR text",
            };
            state.addFile("PR-001", file);

            expect(state.projects[0].files[1].content).toBe("base64content");
            expect(state.projects[0].files[1].ocrText).toBe("OCR text");
        });

        it("handles empty projects array", () => {
            state.projects = [];
            const file: ProjectFile = { name: "ghost.pdf", size: "0 B", type: "PDF", uploadedAt: "2026-01-01" };
            state.addFile("PR-001", file);
            // Should not throw
            expect(state.projects).toEqual([]);
        });
    });

    describe("addActivity", () => {
        it("adds an activity to an existing project", () => {
            state.addActivity("PR-001", "New Activity", "Description here", "Alice", "success");

            expect(state.projects[0].activities).toHaveLength(2);
            expect(state.projects[0].activities[0].title).toBe("New Activity");
            expect(state.projects[0].activities[0].description).toBe("Description here");
            expect(state.projects[0].activities[0].user).toBe("Alice");
            expect(state.projects[0].activities[0].type).toBe("success");
        });

        it("prepends activity to the beginning of the list", () => {
            state.addActivity("PR-001", "Latest", "Latest desc", "Bob", "warning");

            expect(state.projects[0].activities[0].title).toBe("Latest");
            expect(state.projects[0].activities[1].title).toBe("Started");
        });

        it("assigns a unique id based on Date.now()", () => {
            vi.setSystemTime(new Date("2026-07-15T10:30:00Z"));
            state.addActivity("PR-001", "Timed", "Desc", "User", "error");

            expect(state.projects[0].activities[0].id).toBe("ACT-1784111400000");
        });

        it("assigns today's date as ISO date string", () => {
            vi.setSystemTime(new Date("2026-07-15T00:00:00Z"));
            state.addActivity("PR-001", "Today", "Desc", "User", "info");

            expect(state.projects[0].activities[0].date).toBe("2026-07-15");
        });

        it("supports all activity types", () => {
            const types: Array<"info" | "success" | "warning" | "error"> = ["info", "success", "warning", "error"];
            for (const type of types) {
                state.addActivity("PR-001", `Type ${type}`, "", "User", type);
                expect(state.projects[0].activities[0].type).toBe(type);
            }
        });

        it("does not add activity to non-existent project", () => {
            state.addActivity("NONEXISTENT", "Orphan", "Desc", "User", "info");

            expect(state.projects[0].activities).toHaveLength(1);
            expect(state.projects[1].activities).toHaveLength(1);
        });

        it("does not mutate other projects when adding activity", () => {
            state.addActivity("PR-002", "PR2 Activity", "Desc", "User", "success");

            expect(state.projects[0].activities).toHaveLength(1);
            expect(state.projects[1].activities).toHaveLength(2);
        });

        it("handles empty projects array without throwing", () => {
            state.projects = [];
            expect(() => state.addActivity("PR-001", "Test", "Desc", "User", "info")).not.toThrow();
        });
    });
});
