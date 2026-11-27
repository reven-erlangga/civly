export interface Task {
    id: string;
    name: string;
    completed: boolean;
    description?: string;
    targetDate?: string;
    targetTime?: string;
}

export interface ProjectFile {
    name: string;
    size: string;
    type: string;
    uploadedAt: string;
    content?: string;
    ocrText?: string;
    /** Remote document URL (ImageKit) — set for backend-synced documents. */
    url?: string;
    // Encryption / lock fields (offline-first, client-side AES-GCM)
    encrypted?: boolean;
    encryptedContent?: string; // envelope: salt|iv|ciphertext (base64url)
    encryptedOcr?: string; // envelope for OCR text
}

export interface Activity {
    id: string;
    date: string;
    title: string;
    description: string;
    user: string;
    type: "info" | "success" | "warning" | "error";
}

export interface Manager {
    name: string;
    avatar: string;
    role: string;
    email: string;
    phone: string;
    nip: string;
    department: string;
}

export interface Project {
    id: string;
    name: string;
    companyId: string;
    company: string; // Winning bidder / Contractor
    description: string;
    status: "In Progress" | "Planning" | "Completed" | "On Hold";
    priority: "High" | "Medium" | "Low";
    dueDate: string; // Tender deadline / Target completion
    budget: string; // Procurement Budget / Nilai Kontrak
    manager: Manager;
    tasks: Task[];
    assets: string[]; // Procured Items / Materials
    files: ProjectFile[];
    activities: Activity[];
    events?: any[];
}

class ProjectsState {
    projects = $state<Project[]>([]);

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

export const projectsState = new ProjectsState();
