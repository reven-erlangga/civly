<script lang="ts">
    import { fly } from "svelte/transition";
    import { Share2, Printer, Pencil, Phone, Mail, X } from "@lucide/svelte";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
import { ArrowLeft } from "@lucide/svelte";
    import { t } from "$lib/utils/i18n";
    import SocialButton from "$lib/components/atoms/SocialButton.svelte";
    import { tabsState } from "$lib/stores/tabs.svelte";
    import { uiState } from "$lib/stores/ui.svelte";
    import type { Procurement, ProcurementMilestone, ProcurementAsset } from "../types/procurement.type";
    import { createProcurementFetchStore } from "../stores/procurement-fetch.stores";
    import ProcurementFormModal from "../components/ProcurementFormModal.svelte";
    import MilestoneModal from "../components/MilestoneModal.svelte";
    import AssetModal from "../components/AssetModal.svelte";
    import AssetList from "../components/AssetList.svelte";
    import { fetchDocuments, uploadDocument, deleteDocument, type ProcurementDocumentResult } from "../services/document.service";
    import { fetchMilestones, addMilestone, toggleMilestone, updateMilestone, deleteMilestone, fetchActivities, type Activity } from "../services/milestone.service";
    import { fetchAssets, addAsset, updateAsset, deleteAsset } from "../services/asset.service";
    import { tick } from "svelte";

    import TaskList from "$lib/components/molecules/TaskList.svelte";
    import EventList from "$lib/components/molecules/EventList.svelte";
    import FileUploader from "$lib/components/organisms/FileUploader.svelte";
    import DateTimePicker from "$lib/components/molecules/DateTimePicker.svelte";
    import TimelineFeed from "$lib/components/organisms/TimelineFeed.svelte";
    import { projectsState } from "$lib/stores/projects.svelte";
    import { contextMenuState } from "../../../core/context-menu/stores/context-menu.stores.svelte";
    import { saveLocalOnly, getLocalPreference } from "@shared/utils/sync.util";
    import { lockFileAction, unlockFileAction, isFileLocked, forgetUnlockedFile } from "$lib/stores/file-lock.stores";
    import { isValidPin } from "$lib/utils/crypto.util";
    
    import Modal from "$lib/components/atoms/Modal.svelte";
    import Input from "$lib/components/atoms/Input.svelte";
    import Textarea from "$lib/components/atoms/Textarea.svelte";
    import Button from "$lib/components/atoms/Button.svelte";

    let { tab } = $props<{ tab: { path: string } }>();
    const fetchStore = createProcurementFetchStore();
        const params = $derived(new URLSearchParams(tab.path.includes("?") ? tab.path.split("?")[1] : ""));
    const projectId = $derived(params.get("id"));
    const selectedStore = fetchStore.selected;
    const project = $derived($selectedStore);
    const matchedProject = $derived(projectsState.projects.find(p => p.id === projectId) || null);

    let showEditModal = $state(false);
    let showMilestoneModal = $state(false);
    let editingMilestone: ProcurementMilestone | null = $state(null);
    let milestones = $state<ProcurementMilestone[]>([]);
    let assets = $state<ProcurementAsset[]>([]);
    let documents = $state<ProcurementDocumentResult[]>([]);
    let activities = $state<Activity[]>([]);
    let isUploading = $state(false);
    let showAssetModal = $state(false);
    let editingAsset: ProcurementAsset | null = $state(null);

    $effect(() => { if (projectId) fetchStore.loadById(projectId); });

    async function saveLocalData() {
        if (!projectId || !matchedProject) return;
        try {
            await saveLocalOnly(`tasks_${projectId}`, JSON.stringify(matchedProject.tasks || []));
            await saveLocalOnly(`docs_${projectId}`, JSON.stringify(matchedProject.files || []));
            await saveLocalOnly(`events_${projectId}`, JSON.stringify(matchedProject.events || []));
            await saveLocalOnly(`activities_${projectId}`, JSON.stringify(matchedProject.activities || []));
        } catch (e) {
            console.error("Failed to save local data to preferences:", e);
        }
    }

    async function loadExtras() {
        if (!projectId) return;
        if (!uiState.isActivated) {
            if (!matchedProject) return;
            try {
                const storedTasks = await getLocalPreference(`tasks_${projectId}`);
                const storedDocs = await getLocalPreference(`docs_${projectId}`);
                const storedEvents = await getLocalPreference(`events_${projectId}`);
                const storedActivities = await getLocalPreference(`activities_${projectId}`);

                if (storedTasks) matchedProject.tasks = JSON.parse(storedTasks);
                if (storedDocs) matchedProject.files = JSON.parse(storedDocs);
                if (storedEvents) matchedProject.events = JSON.parse(storedEvents);
                if (storedActivities) matchedProject.activities = JSON.parse(storedActivities);

                projectsState.projects = [...projectsState.projects];
            } catch (e) {
                console.error("Failed to load local data from preferences:", e);
            }
            return;
        }
        const srv = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
        milestones = await fetchMilestones(srv, projectId);
        assets = await fetchAssets(srv, projectId);
        documents = await fetchDocuments(srv, projectId);
        activities = await fetchActivities(srv, projectId);
    }
    $effect(() => { if (project && projectId && (uiState.isActivated || matchedProject)) loadExtras(); });

    function onUpdated() { showEditModal = false; }
    function goBack() {
        tabsState.openTab("procurement", "Procurement", "/procurement", "m-box");
        tabsState.closeTab(tab.id);
    }

    function sc(s: string) { const m: Record<string, string> = { Draft: "#8e8e93", Active: "#0a84ff", Completed: "#30d158", Cancelled: "#ff453a" }; return m[s] || "#8e8e93"; }
    function pc(p: string) { const m: Record<string, string> = { High: "#ff453a", Medium: "#ff9f0a", Low: "#30d158" }; return m[p] || "#8e8e93"; }

    // Derived states mapping GraphQL data to widget compatible formats
    const taskItems = $derived(
        uiState.isActivated
            ? milestones.map(m => ({
                  id: m.id,
                  name: m.name,
                  completed: m.status === "completed"
              }))
            : (matchedProject?.tasks || []).map(t => ({
                  id: t.id,
                  name: t.name,
                  completed: t.completed
              }))
    );

    const fileItems = $derived(
        uiState.isActivated
            ? documents.map(doc => ({
                  id: doc.id,
                  name: doc.documentName || doc.url.split('/').pop() || "Document",
                  type: (doc.documentName || doc.url).split('.').pop()?.toUpperCase() || "DOC"
              }))
            : (matchedProject?.files || []).map(f => ({
                  id: f.name,
                  name: f.name,
                  type: f.type || "DOC",
                  isPinned: isFileLocked(f)
              }))
    );

    const activityItems = $derived(
        uiState.isActivated
            ? activities.map(a => ({
                  id: a.id,
                  date: a.createdAt ? new Date(a.createdAt).toLocaleDateString("id-ID") : "",
                  title: a.action,
                  description: a.description,
                  user: "System",
                  type: "info" as const
              }))
            : (matchedProject?.activities || []).map(act => ({
                  id: act.id,
                  date: act.date,
                  title: act.title,
                  description: act.description,
                  user: act.user,
                  type: act.type || "info"
              }))
    );

    // local project sync for events
    $effect(() => {
        if (projectId && project && !projectsState.projects.some(p => p.id === projectId)) {
            projectsState.projects.push({
                id: projectId,
                name: project.name,
                companyId: project.clientId || "",
                company: project.client?.name || "-",
                description: project.description || "",
                status: "In Progress",
                priority: "Medium",
                dueDate: project.deadline || "-",
                budget: `Rp ${Number(project.budget).toLocaleString("id-ID")}`,
                manager: {
                    name: project.officer?.name || "-",
                    role: project.officer?.title || "-",
                    email: project.officer?.email?.censored || "",
                    phone: project.officer?.phone?.censored || "",
                    nip: "",
                    department: "",
                    avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${project.officer?.name || 'Aria'}`
                },
                tasks: [],
                assets: [],
                files: [],
                activities: [],
                events: []
            });
            projectsState.projects = [...projectsState.projects];
        }
    });

    const events = $derived(matchedProject?.events || []);

    // Widget Action Handlers
    async function handleToggleTask(id: string) {
        if (!uiState.isActivated) {
            if (!matchedProject) return;
            const task = matchedProject.tasks.find(t => t.id === id);
            if (task) {
                task.completed = !task.completed;
                projectsState.projects = [...projectsState.projects];
                projectsState.addActivity(
                    projectId!,
                    task.completed ? "Tugas Selesai" : "Tugas Dibuka Kembali",
                    `Tugas "${task.name}" ditandai sebagai ${task.completed ? 'selesai' : 'belum selesai'}.`,
                    "User",
                    task.completed ? "success" : "info"
                );
                await saveLocalData();
            }
            return;
        }

        const m = milestones.find(item => item.id === id);
        if (m && project) {
            const nextStatus = m.status === "completed" ? "active" : "completed";
            const srv = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
            await toggleMilestone(srv, m.id, nextStatus);
            milestones = await fetchMilestones(srv, project.id);
            activities = await fetchActivities(srv, project.id);
        }
    }

    function openAddTask() {
        editingMilestone = null;
        showMilestoneModal = true;
    }

    function handleTaskContextMenu(e: MouseEvent, taskItem: any) {
        contextMenuState.show(e, taskItem, [
            {
                label: "Properties",
                icon: "m-gear",
                action: () => {
                    let taskDetail = null;
                    if (uiState.isActivated) {
                        taskDetail = milestones.find(m => m.id === taskItem.id);
                    } else {
                        const localT = matchedProject?.tasks.find(t => t.id === taskItem.id);
                        if (localT) {
                            taskDetail = {
                                id: localT.id,
                                name: localT.name,
                                description: localT.description,
                                status: localT.completed ? "completed" : "active",
                                targetDate: localT.targetDate
                            };
                        }
                    }
                    if (taskDetail) {
                        uiState.openProperties({
                            id: taskDetail.id,
                            name: taskDetail.name,
                            description: taskDetail.description || taskDetail.description || "",
                            status: taskDetail.status === "completed" ? "Completed" : "Active",
                            dueDate: taskDetail.targetDate || ""
                        });
                    }
                }
            },
            {
                label: "Edit Task",
                icon: "m-edit",
                action: () => openEditTask(taskItem)
            },
            { label: "divider" },
            {
                label: "Hapus Task",
                danger: true,
                icon: "m-trash",
                action: () => handleDeleteTask(taskItem)
            }
        ]);
    }

    function handleEventContextMenu(e: MouseEvent, eventItem: any) {
        contextMenuState.show(e, eventItem, [
            {
                label: "Properties",
                icon: "m-gear",
                action: () => {
                    uiState.openProperties({
                        id: eventItem.id || `EV-${eventItem.day}-${eventItem.month}`,
                        name: eventItem.title,
                        description: eventItem.description || eventItem.location || "",
                        status: "Active",
                        dueDate: `${eventItem.year}-${String(eventItem.month).padStart(2, '0')}-${String(eventItem.day).padStart(2, '0')}${eventItem.startTime ? ' ' + eventItem.startTime : ''}`
                    });
                }
            },
            {
                label: "Edit Event",
                icon: "m-pencil",
                action: () => openEditEvent(eventItem)
            },
            { label: "divider" },
            {
                label: "Hapus Event",
                danger: true,
                icon: "m-trash",
                action: () => handleDeleteEvent(eventItem)
            }
        ]);
    }

    async function handleDeleteEvent(eventItem: any) {
        if (!matchedProject) return;
        if (confirm(`Hapus event "${eventItem.title}"?`)) {
            matchedProject.events = (matchedProject.events || []).filter(e => e.id !== eventItem.id);
            projectsState.projects = [...projectsState.projects];
            projectsState.addActivity(
                projectId!,
                "Event Dihapus",
                `Event "${eventItem.title}" telah dihapus dari jadwal.`,
                "User",
                "warning"
            );
            await saveLocalData();
        }
    }

    function openEditTask(taskItem: any) {
        if (uiState.isActivated) {
            const m = milestones.find(item => item.id === taskItem.id);
            if (m) {
                editingMilestone = m;
                showMilestoneModal = true;
            }
        } else {
            if (!matchedProject) return;
            const t = matchedProject.tasks.find(x => x.id === taskItem.id);
            if (t) {
                editingMilestone = {
                    id: t.id,
                    name: t.name,
                    description: t.description || "",
                    targetDate: t.targetDate || "",
                    status: t.completed ? "completed" : "active",
                    procurementId: projectId!
                };
                showMilestoneModal = true;
            }
        }
    }

    async function handleDeleteTask(taskItem: any) {
        if (confirm(`Hapus tugas "${taskItem.name}"?`)) {
            if (!uiState.isActivated) {
                if (!matchedProject) return;
                matchedProject.tasks = matchedProject.tasks.filter(t => t.id !== taskItem.id);
                projectsState.projects = [...projectsState.projects];
                projectsState.addActivity(
                    projectId!,
                    "Tugas Dihapus",
                    `Tugas "${taskItem.name}" telah dihapus secara lokal.`,
                    "User",
                    "warning"
                );
                await saveLocalData();
                return;
            }

            if (!project) return;
            const srv = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
            await deleteMilestone(srv, taskItem.id);
            milestones = await fetchMilestones(srv, project.id);
            activities = await fetchActivities(srv, project.id);
        }
    }

    async function handleAddMilestone(data: { name: string; description?: string | null; targetDate?: string | null }) {
        if (!uiState.isActivated) {
            if (!matchedProject) return;
            const currentMilestone = editingMilestone;
            if (currentMilestone) {
                const task = matchedProject.tasks.find(t => t.id === currentMilestone.id);
                if (task) {
                    task.name = data.name;
                    task.description = data.description || "";
                    task.targetDate = data.targetDate || "";
                    projectsState.projects = [...projectsState.projects];
                    if (uiState.selectedItem && uiState.selectedItem.id === currentMilestone.id) {
                        uiState.selectedItem = {
                            id: currentMilestone.id,
                            name: data.name,
                            description: data.description || "",
                            status: uiState.selectedItem.status,
                            dueDate: data.targetDate || ""
                        };
                    }
                    projectsState.addActivity(
                        projectId!,
                        "Tugas Diubah",
                        `Nama tugas diubah menjadi "${data.name}".`,
                        "User",
                        "info"
                    );
                }
            } else {
                matchedProject.tasks.push({
                    id: `T-${Date.now()}`,
                    name: data.name,
                    description: data.description || "",
                    targetDate: data.targetDate || "",
                    completed: false
                });
                projectsState.projects = [...projectsState.projects];
                projectsState.addActivity(
                    projectId!,
                    "Tugas Baru Ditambahkan",
                    `Tugas "${data.name}" telah ditambahkan ke proyek.`,
                    "User",
                    "info"
                );
            }
            await saveLocalData();
            showMilestoneModal = false;
            editingMilestone = null;
            return;
        }

        if (!project) return;
        const srv = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
        if (editingMilestone) {
            await updateMilestone(srv, editingMilestone.id, {
                name: data.name,
                description: data.description,
                targetDate: data.targetDate
            });
            if (uiState.selectedItem && uiState.selectedItem.id === editingMilestone.id) {
                uiState.selectedItem = {
                    id: editingMilestone.id,
                    name: data.name,
                    description: data.description || "",
                    status: uiState.selectedItem.status,
                    dueDate: data.targetDate || ""
                };
            }
        } else {
            await addMilestone(srv, project.id, data);
        }
        showMilestoneModal = false;
        editingMilestone = null;
        milestones = await fetchMilestones(srv, project.id);
        activities = await fetchActivities(srv, project.id);
    }

    function openAddAsset() {
        editingAsset = null;
        showAssetModal = true;
    }

    function openEditAsset(asset: ProcurementAsset) {
        editingAsset = asset;
        showAssetModal = true;
    }

    async function handleAddAsset(data: { assetName: string; specification?: string | null; quantity?: number | null; unit?: string | null }) {
        if (!project) return;
        const srv = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
        if (editingAsset) {
            await updateAsset(srv, editingAsset.id, {
                assetName: data.assetName,
                specification: data.specification ?? undefined,
                quantity: data.quantity ?? undefined,
                unit: data.unit ?? undefined,
            });
        } else {
            await addAsset(srv, project.id, {
                assetName: data.assetName,
                specification: data.specification ?? undefined,
                quantity: data.quantity ?? undefined,
                unit: data.unit ?? undefined,
            });
        }
        showAssetModal = false;
        editingAsset = null;
        assets = await fetchAssets(srv, project.id);
        activities = await fetchActivities(srv, project.id);
    }

    async function handleDeleteAsset(asset: ProcurementAsset) {
        if (confirm(`Hapus aset "${asset.assetName}"?`)) {
            if (!project) return;
            const srv = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
            await deleteAsset(srv, asset.id);
            assets = assets.filter((a) => a.id !== asset.id);
            activities = await fetchActivities(srv, project.id);
        }
    }

    async function handleUploadFiles(uploadedFiles: File[]) {
        if (!uiState.isActivated) {
            if (!matchedProject) return;
            for (const f of uploadedFiles) {
                projectsState.addFile(projectId!, {
                    name: f.name,
                    size: `${(f.size / (1024 * 1024)).toFixed(1)} MB`,
                    type: f.name.split('.').pop()?.toUpperCase() || "DOC",
                    uploadedAt: new Date().toISOString().split('T')[0]
                });
                projectsState.addActivity(
                    projectId!,
                    "Dokumen Baru Diunggah",
                    `Dokumen "${f.name}" telah diunggah ke lampiran proyek.`,
                    "User",
                    "success"
                );
            }
            await saveLocalData();
            return;
        }

        if (!project) return;
        isUploading = true;
        const srv = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
        for (const f of uploadedFiles) {
            await uploadDocument(srv, project.id, f);
        }
        isUploading = false;
        documents = await fetchDocuments(srv, project.id);
        activities = await fetchActivities(srv, project.id);
    }

    function handleOpenFile(fileItem: any) {
        if (projectId) {
            tabsState.openTab(
                `preview-${projectId}-${fileItem.name}`,
                fileItem.name,
                `/procurement?id=${projectId}&previewFile=${encodeURIComponent(fileItem.name)}`,
                "m-folder",
            );
            return;
        }

        const doc = documents.find(d => d.id === fileItem.id);
        if (doc?.url) {
            import("@tauri-apps/plugin-opener").then(({ openUrl }) =>
                openUrl(doc.url).catch(() => {
                    window.open(doc.url, "_blank");
                }),
            );
        }
    }

    async function handleTogglePin(fileItem: any) {
        if (!uiState.isActivated) {
            if (!matchedProject || !projectId) return;
            const target = matchedProject.files.find(f => f.name === fileItem.name);
            if (!target) return;

            if (isFileLocked(target)) {
                // Unlock: ask for the PIN to decrypt content.
                lockTargetName = fileItem.name;
                lockError = "";
                lockPin = "";
                showLockPinModal = true;
                return;
            }

            // Lock: ask for a new PIN, then encrypt content.
            lockTargetName = fileItem.name;
            lockError = "";
            lockPin = "";
            showLockPinModal = true;
            return;
        }

        if (!project) return;
        if (confirm(`Hapus dokumen "${fileItem.name}"?`)) {
            const srv = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
            await deleteDocument(srv, fileItem.id);
            documents = documents.filter((d) => d.id !== fileItem.id);
            activities = await fetchActivities(srv, project.id);
        }
    }

    // Confirm lock/unlock with the entered PIN.
    async function confirmLock() {
        if (!projectId || !matchedProject || !lockTargetName) return;
        if (!isValidPin(lockPin)) { lockError = "PIN harus 6 digit."; return; }
        const target = matchedProject.files.find(f => f.name === lockTargetName);
        if (!target) return;
        lockBusy = true;
        lockError = "";
        try {
            if (isFileLocked(target)) {
                // Decrypt + replace in-memory file with plaintext (kept encrypted on disk).
                const unlocked = await unlockFileAction(projectId, target, lockPin);
                Object.assign(target, unlocked);
            } else {
                const locked = await lockFileAction(projectId, target, lockPin);
                Object.assign(target, locked);
            }
            projectsState.projects = [...projectsState.projects];
            await saveLocalData();
            showLockPinModal = false;
            lockTargetName = null;
            lockPin = "";
        } catch (e) {
            lockError = "PIN salah. Gagal membuka/mengunci berkas.";
        } finally {
            lockBusy = false;
        }
    }

    // Event Modal
    let showAddEventModal = $state(false);
    let editingEvent = $state<any>(null);
    let newEventTitle = $state("");
    let newEventDate = $state("");
    let newEventTime = $state("09:00");
    let newEventDesc = $state("");
    let newEventLocation = $state("");

    // ---- File lock (encryption) state ---- //
    let lockTargetName = $state<string | null>(null); // file being locked/unlocked
    let showLockPinModal = $state(false);
    let lockPin = $state("");
    let lockError = $state("");
    let lockBusy = $state(false);

    function openAddEvent() {
        editingEvent = null;
        newEventTitle = "";
        newEventDate = new Date().toISOString().split('T')[0];
        newEventTime = "09:00";
        newEventDesc = "";
        newEventLocation = "";
        showAddEventModal = true;
    }

    function openEditEvent(eventItem: any) {
        editingEvent = eventItem;
        newEventTitle = eventItem.title;
        newEventDate = `${eventItem.year}-${String(eventItem.month).padStart(2, '0')}-${String(eventItem.day).padStart(2, '0')}`;
        newEventTime = eventItem.startTime || "09:00";
        newEventDesc = eventItem.description || "";
        newEventLocation = eventItem.location || "";
        showAddEventModal = true;
    }

    async function submitAddEvent() {
        if (!matchedProject || !newEventTitle.trim() || !newEventDate) return;
        const dateObj = new Date(newEventDate);
        if (!matchedProject.events) matchedProject.events = [];
        
        if (editingEvent) {
            const ev = matchedProject.events.find(e => e.id === editingEvent.id);
            if (ev) {
                ev.title = newEventTitle.trim();
                ev.day = dateObj.getDate();
                ev.month = dateObj.getMonth() + 1;
                ev.year = dateObj.getFullYear();
                ev.description = newEventDesc.trim();
                ev.location = newEventLocation.trim();
                ev.startTime = newEventTime;
            }
            projectsState.addActivity(
                projectId!,
                "Event Diperbarui",
                `Event "${newEventTitle.trim()}" telah diubah jadwalnya menjadi ${newEventDate} pukul ${newEventTime}.`,
                "User",
                "info"
            );
        } else {
            matchedProject.events.push({
                id: `EV-${Date.now()}`,
                title: newEventTitle.trim(),
                day: dateObj.getDate(),
                month: dateObj.getMonth() + 1,
                year: dateObj.getFullYear(),
                description: newEventDesc.trim(),
                location: newEventLocation.trim(),
                startTime: newEventTime
            });
            projectsState.addActivity(
                projectId!,
                "Event Baru Ditambahkan",
                `Event "${newEventTitle.trim()}" telah dijadwalkan pada ${newEventDate} pukul ${newEventTime}.`,
                "User",
                "info"
            );
        }
        projectsState.projects = [...projectsState.projects];
        await saveLocalData();
        showAddEventModal = false;
        editingEvent = null;
    }

    let isPrinting = $state(false);
    async function dlReport() { isPrinting = true; await tick(); window.print(); }
    async function shareProject() {
        if (!project) return;
        const text = [`${project.id} - ${project.name}`,`Client: ${project.client?.name || "-"}`,`Status: ${project.status}`].join("\n");
        try { await navigator.clipboard.writeText(text); } catch {}
    }
</script>

<div class="flex flex-col h-full w-full p-6 animate-up overflow-auto">
    <!-- Back -->
    <button onclick={goBack} class="flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-[12px] font-extrabold border border-(--glass-border) bg-(--bg-card) text-(--text-dim) hover:text-(--accent) hover:bg-(--accent-dim) cursor-pointer transition-colors self-start mb-4">
        <ArrowLeft size={16} stroke-width={2.5} />
        Kembali ke daftar
    </button>

    {#if project}
    <!-- Header -->
    <div class="flex items-start justify-between gap-4">
        <div class="flex flex-col gap-2">
            <h1 class="text-[22px] font-black text-(--text-main) tracking-tight m-0">{project.name}</h1>
            <div class="flex items-center gap-2 flex-wrap">
                <span class="px-3 py-1 rounded-[8px] text-[11px] font-extrabold uppercase border" style="background:{sc(project.status)}20;color:{sc(project.status)};border-color:{sc(project.status)}30">{project.status}</span>
                <span class="px-3 py-1 rounded-[8px] text-[11px] font-extrabold uppercase border" style="background:{pc(project.priority)}20;color:{pc(project.priority)};border-color:{pc(project.priority)}30">{project.priority}</span>
                {#if project.category}
                    <span class="px-3 py-1 rounded-[8px] text-[11px] font-extrabold uppercase border bg-(--bg-card) text-(--text-dim) border-(--glass-border)">{project.category}</span>
                {/if}
                {#if project.progress != null}
                    <span class="px-3 py-1 rounded-[8px] text-[11px] font-extrabold border bg-(--accent-dim) text-(--accent) border-(--accent)30">{project.progress}%</span>
                {/if}
                <span class="text-[12px] font-bold text-(--text-dim)">{t('common.code')}: {project.code}</span>
            </div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
            <button onclick={() => showEditModal = true} class="flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-[12px] font-extrabold border border-(--glass-border) bg-(--bg-card) text-(--accent) hover:bg-(--accent-dim) cursor-pointer transition-colors"><Pencil size="14" /> Edit</button>
            <button onclick={shareProject} class="flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-[12px] font-extrabold border border-(--glass-border) bg-(--bg-card) text-(--text-dim) hover:text-(--accent) cursor-pointer transition-colors"><Share2 size="14" /> Share</button>
            <button onclick={dlReport} class="flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-[12px] font-extrabold border border-(--glass-border) bg-(--bg-card) text-(--text-dim) hover:text-(--accent) cursor-pointer transition-colors"><Printer size="14" /> Cetak</button>
        </div>
    </div>

    <!-- Content -->
    <div class="grid grid-cols-12 gap-4 w-full mt-5">
        <!-- Detail -->
        <div class="col-span-8 max-lg:col-span-12">
            <div class="glass-card p-5 rounded-[18px] flex flex-col gap-4">
                <h3 class="text-[15px] font-extrabold text-(--text-main) m-0">{t('procurement.detailProject')}</h3>
                <p class="text-[13px] text-(--text-muted) leading-relaxed m-0">{project.description || "Tidak ada deskripsi."}</p>
                <div class="bg-(--bg-card) p-3 rounded-[12px]">
                    <span class="text-[10px] font-extrabold text-(--text-dim) uppercase block">{t('procurement.budgetLabel')}</span>
                    <span class="text-[14px] font-extrabold text-(--text-main) mt-1 block">{project.currency || "IDR"} {Number(project.budget).toLocaleString("id-ID")}</span>
                </div>
                <div class="flex items-center justify-between">
                    <span class="text-[12px] font-extrabold text-(--text-dim) uppercase tracking-[0.06em]">Tanggal Mulai</span>
                    <span class="text-[13px] font-extrabold text-(--text-main)">{project.startDate || "-"}</span>
                </div>
                <div class="flex items-center justify-between">
                    <span class="text-[12px] font-extrabold text-(--text-dim) uppercase tracking-[0.06em]">{t('procurement.deadlineLabel')}</span>
                    <span class="text-[13px] font-extrabold text-(--text-main)">{project.deadline || "-"}</span>
                </div>
                {#if project.location}
                    <div class="flex items-center justify-between">
                        <span class="text-[12px] font-extrabold text-(--text-dim) uppercase tracking-[0.06em]">Lokasi</span>
                        <span class="text-[13px] font-extrabold text-(--text-main)">{project.location}</span>
                    </div>
                {/if}
            </div>
        </div>

        <!-- Pejabat -->
        <div class="col-span-4 max-lg:col-span-12">
            <div class="glass-card p-5 rounded-[18px] flex flex-col gap-3 items-center text-center">
                <h3
                    class="text-[12px] font-extrabold text-(--text-dim) uppercase tracking-wider m-0 self-start"
                >
                    Pejabat Pengadaan
                </h3>
                {#if project.officer}
                    <div
                        class="w-[64px] h-[64px] rounded-full bg-(--accent)/10 flex items-center justify-center mt-2"
                    >
                        <span class="text-[20px] font-black text-(--accent)"
                            >{project.officer.name.charAt(0)}</span
                        >
                    </div>
                    <div class="text-[16px] font-black text-(--text-main) mt-1">
                        {project.officer.name}
                    </div>
                    <div class="text-[13px] font-bold text-(--text-dim)">
                        {project.officer.title || "-"}
                    </div>
                    <div class="flex items-center justify-center gap-3 mt-1">
                        <SocialButton
                            href="tel:{project.officer.phone?.censored ||
                                '#'}"
                            title="Telepon {project.officer.name}"
                        >
                            <Phone size="18" />
                        </SocialButton>
                        <SocialButton
                            href="mailto:{project.officer.email?.censored ||
                                '#'}"
                            title="Email {project.officer.name}"
                        >
                            <Mail size="18" />
                        </SocialButton>
                    </div>
                {:else}
                    <p class="text-[13px] text-(--text-dim) m-0">
                        Tidak ada pejabat.
                    </p>
                {/if}
                <div
                    class="flex items-center justify-between mt-2 pt-2 border-t border-(--glass-border) w-full"
                >
                    <span class="text-[11px] font-bold text-(--text-dim)"
                        >Client</span
                    >
                    <span
                        class="text-[12px] font-extrabold text-(--text-main)"
                        >{project.client?.name || "-"}</span
                    >
                </div>
            </div>
        </div>

        <!-- Documents (12/12) -->
        <div class="col-span-12">
            <FileUploader
                files={fileItems}
                {isUploading}
                onUpload={handleUploadFiles}
                onOpenFile={handleOpenFile}
                onTogglePin={handleTogglePin}
            />
        </div>

        <!-- Tasks (5/12) -->
        <div class="col-span-5 max-lg:col-span-12">
            <TaskList
                tasks={taskItems}
                onToggle={handleToggleTask}
                onAddTask={openAddTask}
                onContextMenu={handleTaskContextMenu}
            />
        </div>

        <!-- Assets (5/12) -->
        <div class="col-span-5 max-lg:col-span-12">
            <AssetList
                {assets}
                onAddAsset={openAddAsset}
                onEditAsset={openEditAsset}
                onDeleteAsset={handleDeleteAsset}
            />
        </div>

        <!-- Events (4/12) -->
        <div class="col-span-4 max-lg:col-span-12">
            <EventList
                {events}
                onAddFollowUp={openAddEvent}
                onContextMenu={handleEventContextMenu}
            />
        </div>

        <!-- Activities Timeline (3/12) -->
        <div class="col-span-3 max-lg:col-span-12">
            <TimelineFeed
                activities={activityItems}
            />
        </div>
    </div>
    {/if}
</div>

<Modal
    bind:open={showAddEventModal}
    title={editingEvent ? "Edit Event Kalender" : "Tambah Event Kalender"}
    subtitle={editingEvent ? "Ubah detail event atau rapat penting untuk proyek ini." : "Jadwalkan kegiatan atau rapat penting terkait proyek ini."}
    maxWidth="480px"
>
    <div class="flex flex-col gap-4">
        <Input
            bind:value={newEventTitle}
            label="Judul Event"
            placeholder="Masukkan judul event..."
        />
        <div class="flex gap-4">
            <div class="flex-1">
                <DateTimePicker
                    mode="date"
                    bind:value={newEventDate}
                    label="Tanggal Event"
                />
            </div>
            <div class="w-1/3">
                <DateTimePicker
                    mode="time"
                    bind:value={newEventTime}
                    label="Waktu"
                    align="right"
                />
            </div>
        </div>
        <Input
            bind:value={newEventLocation}
            label="Lokasi / Tautan"
            placeholder="Masukkan lokasi atau link rapat..."
        />
        <Textarea
            bind:value={newEventDesc}
            label="Deskripsi / Catatan"
            placeholder="Masukkan rincian event..."
            rows={3}
        />
        <div class="flex justify-end gap-2.5 mt-2">
            <Button variant="secondary" onclick={() => (showAddEventModal = false)}>Batal</Button>
            <Button variant="primary" onclick={submitAddEvent}>Simpan</Button>
        </div>
    </div>
</Modal>

<ProcurementFormModal bind:show={showEditModal} editProcurement={project} onClose={() => showEditModal = false} onSaved={onUpdated} />
<MilestoneModal bind:show={showMilestoneModal} milestone={editingMilestone} onClose={() => { showMilestoneModal = false; editingMilestone = null; }} onSave={handleAddMilestone} />
<AssetModal bind:show={showAssetModal} asset={editingAsset} onClose={() => { showAssetModal = false; editingAsset = null; }} onSave={handleAddAsset} />

<!-- File lock PIN modal -->
{#if showLockPinModal}
    <div class="fixed inset-0 z-[1000000] flex items-center justify-center bg-black/50" role="presentation">
        <div class="glass-card p-6 rounded-[20px] flex flex-col items-center gap-4 min-w-[300px]" onclick={(e) => e.stopPropagation()} role="presentation">
            <h3 class="text-[16px] font-black text-(--text-main) m-0">{(lockTargetName && matchedProject?.files.find(f => f.name === lockTargetName) && isFileLocked(matchedProject.files.find(f => f.name === lockTargetName)!)) ? 'Masukkan PIN untuk membuka berkas' : 'Kunci berkas dengan PIN 6 digit'}</h3>
            <div class="flex gap-3">
                {#each Array(6) as _, i}
                    <div class="w-[14px] h-[14px] rounded-full border-2 border-(--glass-border)" class:bg-(--accent)!={lockPin[i]} class:border-(--accent)!={lockPin[i]}></div>
                {/each}
            </div>
            {#if lockError}<p class="text-[12px] font-bold text-[#ff3b30] m-0">{lockError}</p>{/if}
            <div class="grid grid-cols-3 gap-2.5 w-full">
                {#each ["1","2","3","4","5","6","7","8","9"] as d}
                    <button onclick={() => { if (lockPin.length < 6) lockPin += d; lockError = ""; }} class="p-3 rounded-[12px] bg-(--bg-card) text-(--text-main) text-[18px] font-extrabold border-none cursor-pointer hover:bg-(--accent)/10 transition-colors">{d}</button>
                {/each}
                <button onclick={() => lockPin = lockPin.slice(0, -1)} aria-label="Hapus angka" title="Hapus" class="p-3 rounded-[12px] bg-(--bg-card) text-(--text-dim) text-[14px] font-extrabold border-none cursor-pointer hover:bg-(--accent)/10 transition-colors">
                    <X size={16} stroke-width={2.5} />
                </button>
                <button onclick={() => { if (lockPin.length < 6) lockPin += "0"; lockError = ""; }} class="p-3 rounded-[12px] bg-(--bg-card) text-(--text-main) text-[18px] font-extrabold border-none cursor-pointer hover:bg-(--accent)/10 transition-colors">0</button>
                <button onclick={confirmLock} disabled={lockPin.length !== 6 || lockBusy} class="p-3 rounded-[12px] border-none bg-(--accent) text-white text-[14px] font-extrabold cursor-pointer disabled:opacity-30 hover:opacity-90 transition-opacity">{lockBusy ? "..." : 'OK'}</button>
            </div>
            <button class="text-[12px] font-bold text-(--text-dim) cursor-pointer bg-none border-none" onclick={() => { showLockPinModal = false; lockTargetName = null; lockPin = ""; lockError = ""; }}>Batal</button>
        </div>
    </div>
{/if}
