<script lang="ts">
    import { fly } from "svelte/transition";
    import { colors } from "$lib/guidelines";
    import { Share2, Printer, Pencil, Phone, Mail, X, Delete } from "@lucide/svelte";
import { ArrowLeft } from "@lucide/svelte";
    import { TaskList, EventList, DateTimePicker } from "$lib/components/molecules";
    import { DynamicIcon, SocialButton, Modal, Input, Textarea, Button, Toast } from "$lib/components/atoms";
    import { t, getLocaleTag } from "$lib/utils/i18n";
    import { tabsState } from "$lib/stores/tabs/tabs.svelte";
    import { openPage } from "$lib/navigation/open-page";
    import { uiState } from "$lib/stores/ui/ui.svelte";
    import { resolveServerUrl } from "@shared/utils/server-url.util";
    import type { Procurement, ProcurementMilestone, ProcurementAsset } from "../../shared/types/procurement.type";
    import { ProcurementStatus } from "../../shared/types/procurement.type";
    import { updateProcurement } from "../../shared/services/procurement-repository.service";
    import { createProcurementFetchStore } from "../stores/procurement-fetch.stores";
    import RemoveProcurement from "../../remove/Index.svelte";
    import { openConfirmDelete } from "../../remove/stores/remove-procurement.stores";
    import { ProcurementModal as ProcurementFormModal } from "$lib/components/molecules";
    import MilestoneModal from "../../shared/parts/MilestoneModal.svelte";
    import AssetModal from "../../shared/parts/AssetModal.svelte";
    import AssetList from "./AssetList.svelte";
    import { fetchDocuments, uploadDocument, deleteDocument, type ProcurementDocumentResult } from "../../shared/services/document.service";
    import { fetchMilestones, addMilestone, toggleMilestone, updateMilestone, deleteMilestone, fetchActivities, type Activity } from "../../shared/services/milestone.service";
    import { addAsset, updateAsset, deleteAsset } from "../../shared/services/asset.service";
    import { tick, untrack } from "svelte";
    import { FileUploader } from "$lib/components/organisms";
    import { TimelineFeed } from "$lib/components/organisms";
    import { projectsState } from "$lib/stores/projects/projects.svelte";
    import { companiesState } from "$lib/stores/companies/companies.svelte";
    import { scheduleTaskReminderCheck } from "../../../../notifications/shared/utils/reminder-scheduler";
    import { contextMenuState } from "../../../../core/context-menu/stores/context-menu.stores.svelte";
    import { askConfirm } from "$lib/stores/confirm/confirm.svelte";
    import { saveLocalOnly } from "@shared/utils/sync.util";
    import { lockFileAction, unlockFileAction, removePinAction, isFileLocked, forgetUnlockedFile, getUnlockedFile } from "$lib/stores/file-lock/file-lock.store";
    import { isValidPin } from "$lib/utils/crypto.util";
    import { documentActionStore } from "../../../../content/doc-viewer/stores/document-action.stores.svelte";
    import { applyScrollTop, getRememberedScrollTop, rememberScrollTop } from "@shared/utils/scroll-memory.util";
import { loadLocalExtras, fetchRemoteExtras, saveLocalExtras, saveAssets } from "../stores/procurement-detail.stores";
import { toggleTaskLocal, deleteTaskLocal, upsertMilestoneLocal } from "../stores/procurement-tasks.stores";
import { upsertAssetLocal, deleteAssetLocal } from "../stores/procurement-assets.stores";
import { submitEventLocal, deleteEventLocal, ensureEventsMirrored } from "../stores/procurement-events.stores";
import { uploadFilesLocal, deleteFileLocal } from "../stores/procurement-documents.stores";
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

    async function loadExtras(id: string) {
        if (!id) return;
        const local = await loadLocalExtras(id, project);
        assets = local.assets;
        // Now that events are hydrated, mirror them into the calendar store
        // (idempotent; also backfills events created before the mirror existed).
        void ensureEventsMirrored(id);

        if (uiState.isBackendConnected) {
            try {
                const srv = resolveServerUrl();
                const remote = await fetchRemoteExtras(srv, id);
                if (remote.milestones.length > 0) milestones = remote.milestones;
                if (remote.assets.length > 0) {
                    const localMap = new Map(assets.map(x => [x.id, x]));
                    for (const r of remote.assets) {
                        localMap.set(r.id, r);
                    }
                    assets = Array.from(localMap.values());
                    await saveLocalOnly(`assets_${id}`, JSON.stringify(assets));
                }
                if (remote.documents.length > 0) documents = remote.documents;
                if (remote.activities.length > 0) activities = remote.activities;
            } catch (err) {
                console.warn("Could not fetch remote extras, using local data:", err);
            }
        }
    }

    $effect(() => {
        if (projectId) {
            // untrack: loadExtras reads `project` and other stores, and writes
            // back into them (projectsState/local prefs). Tracking those reads
            // here makes the effect re-trigger itself in an infinite loop.
            // The effect must depend on `projectId` only.
            untrack(() => loadExtras(projectId));
        }
    });

    // Detail scroll lives inside the tab, so the workspace cannot restore it.
    // Remember it per tab: returning from a file preview lands where the user
    // left off instead of jumping to the top.
    let scrollContainer = $state<HTMLDivElement | null>(null);
    const scrollKey = $derived(`procurement-detail:${tab.id}`);
    let restorePending = true;

    function handleDetailScroll(event: Event) {
        // Programmatic scrollTop changes (our restore) must never overwrite the
        // remembered offset, otherwise a clamped restore resets it to ~0.
        if (!scrollContainer || !event.isTrusted) return;
        rememberScrollTop(scrollKey, scrollContainer.scrollTop);
    }

    // Keep the last offset even if the page is torn down without a scroll event.
    $effect(() => {
        const el = scrollContainer;
        const key = scrollKey;
        return () => {
            if (el && el.scrollTop > 0) rememberScrollTop(key, el.scrollTop);
        };
    });

    $effect(() => {
        // Re-attempt while the detail content is still growing.
        void project?.id;
        void documents.length;
        void assets.length;
        void milestones.length;
        const target = getRememberedScrollTop(scrollKey);
        if (!scrollContainer || target <= 0 || !restorePending) return;
        if (applyScrollTop(scrollContainer, target)) restorePending = false;
    });

    function onUpdated() { showEditModal = false; }

    function goBack() {
        // `tab` is reactive: read the id before navigation switches the active tab.
        const detailTabId = tab.id;
        openPage("procurement");
        tabsState.closeTab(detailTabId);
    }

    function handleDetailContextMenu(e: MouseEvent) {
        if (!project) return;
        contextMenuState.show(e, project, [
            {
                label: t('procurement.properties'),
                icon: "m-gear",
                action: () => uiState.openProperties({
                    id: project.id,
                    name: project.name,
                    status: project.status,
                    priority: project.priority,
                    budget: `${project.currency || "IDR"} ${Number(project.budget).toLocaleString(getLocaleTag())}`,
                    deadline: project.deadline || "",
                    startDate: project.startDate || "",
                    location: project.location || "",
                    officer: { name: project.officer?.name || "-" },
                }),
            },
            {
                label: t('procurement.edit'),
                icon: "m-edit",
                action: () => { showEditModal = true; },
            },
            {
                label: t('procurement.auditLog'),
                icon: "m-list",
                action: () => openPage("logs"),
            },
            { label: "divider" },
            {
                label: t('procurement.delete'),
                danger: true,
                icon: "m-trash",
                action: () => handleDeleteProcurement(),
            },
        ]);
    }

    function handleDeleteProcurement() {
        if (!project) return;
        openConfirmDelete(project);
    }

    function sc(s: string) { const m: Record<string, string> = { Draft: colors.textDim, Active: colors.accentBright, Completed: colors.success, Cancelled: colors.danger }; return m[s] || colors.textDim; }
    function pc(p: string) { const m: Record<string, string> = { High: colors.danger, Medium: colors.warning, Low: colors.success }; return m[p] || colors.textDim; }

    // ---- Status transitions (Draft → Active → Completed / Cancelled) ---- //
    const statusOptions: ProcurementStatus[] = [
        ProcurementStatus.Draft,
        ProcurementStatus.Active,
        ProcurementStatus.Completed,
        ProcurementStatus.Cancelled,
    ];
    let statusBusy = $state(false);

    async function changeStatus(next: ProcurementStatus) {
        if (!project || statusBusy || project.status === next) return;
        statusBusy = true;
        try {
            await updateProcurement(resolveServerUrl(), project.id, { status: next });
            // Keep the loaded detail intact (only the status changed); the
            // local re-read of the row would drop the joined officer/client.
            const current = $selectedStore;
            if (current) fetchStore.setSelected({ ...current, status: next });
            const matched = projectsState.projects.find(p => p.id === project.id);
            if (matched) {
                // The project mirror uses its own status union; keep the raw
                // procurement status so both views stay in sync.
                (matched as any).status = next;
                projectsState.projects = [...projectsState.projects];
            }
            showToast(`Status diubah ke ${next}`, "success");
        } catch (e: any) {
            showToast(e?.message || t('procurement.statusChangeFailed'), "error");
        } finally {
            statusBusy = false;
        }
    }

    // Derived states mapping GraphQL data or local SQLite data to widget compatible formats
    const taskItems = $derived(
        milestones.length > 0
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
        documents.length > 0
            ? documents.map(doc => ({
                  id: doc.id,
                  name: doc.documentName || doc.url.split('/').pop() || "Document",
                  type: (doc.documentName || doc.url).split('.').pop()?.toUpperCase() || "DOC",
                  url: doc.url
              }))
            : (matchedProject?.files || []).map(f => ({
                  id: f.name,
                  name: f.name,
                  type: f.type || "DOC",
                  isPinned: isFileLocked(f),
                  url: f.url
              }))
    );

    const activityItems = $derived(
        activities.length > 0
            ? activities.map(a => ({
                  id: a.id,
                  date: a.createdAt ? new Date(a.createdAt).toLocaleDateString(getLocaleTag()) : "",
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

    $effect(() => {
        if (projectId && project) {
            let p = projectsState.projects.find(p => p.id === projectId);
            if (p) {
                if (p.name !== project.name) p.name = project.name;
                if (p.company !== (project.client?.name || "-")) p.company = project.client?.name || "-";
                if (p.description !== (project.description || "")) p.description = project.description || "";
            }
        }
    });

    const events = $derived(matchedProject?.events || []);

    // Widget Action Handlers
    async function handleToggleTask(id: string) {
        if (!uiState.isBackendConnected) {
            await toggleTaskLocal(projectId, id);
            return;
        }

        const m = milestones.find(item => item.id === id);
        if (m && project) {
            const nextStatus = m.status === "completed" ? "active" : "completed";
            const srv = resolveServerUrl();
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
                    if (uiState.isBackendConnected) {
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
                label: t('procurement.deleteEventLabel'),
                danger: true,
                icon: "m-trash",
                action: () => handleDeleteEvent(eventItem)
            }
        ]);
    }

    async function handleDeleteEvent(eventItem: any) {
        if (!matchedProject) return;
        if (await askConfirm(t('procurement.deleteEventConfirm', { name: eventItem.title }))) {
            await deleteEventLocal(projectId, eventItem.id);
        }
    }

    function openEditTask(taskItem: any) {
        if (uiState.isBackendConnected) {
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
                    targetTime: t.targetTime || "",
                    status: t.completed ? "completed" : "active",
                    procurementId: projectId!
                };
                showMilestoneModal = true;
            }
        }
    }

    async function handleDeleteTask(taskItem: any) {
        if (await askConfirm(t('procurement.deleteTaskConfirm', { name: taskItem.name }))) {
            if (!uiState.isBackendConnected) {
                await deleteTaskLocal(projectId, taskItem.id);
                return;
            }

            if (!project) return;
            const srv = resolveServerUrl();
            await deleteMilestone(srv, taskItem.id);
            milestones = await fetchMilestones(srv, project.id);
            activities = await fetchActivities(srv, project.id);
        }
    }

    async function handleAddMilestone(data: { name: string; description?: string | null; targetDate?: string | null; targetTime?: string | null }) {
        const wasEditing = editingMilestone;
        await upsertMilestoneLocal(projectId, data, wasEditing?.id ?? null);
        showMilestoneModal = false;
        editingMilestone = null;
        scheduleTaskReminderCheck();

        // Best-effort background sync if connected
        if (uiState.isBackendConnected && project) {
            try {
                const srv = resolveServerUrl();
                if (wasEditing) {
                    await updateMilestone(srv, wasEditing.id, {
                        name: data.name,
                        description: data.description,
                        targetDate: data.targetDate
                    });
                } else {
                    await addMilestone(srv, project.id, data);
                }
            } catch {}
        }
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
        const wasEditing = editingAsset;
        assets = await upsertAssetLocal(projectId, assets, data, wasEditing?.id ?? null);
        showAssetModal = false;
        editingAsset = null;

        // Best-effort background sync if connected
        if (uiState.isBackendConnected && project) {
            try {
                const srv = resolveServerUrl();
                if (wasEditing) {
                    await updateAsset(srv, wasEditing.id, {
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
            } catch {}
        }
    }

    async function handleDeleteAsset(asset: ProcurementAsset) {
        if (await askConfirm(t('procurement.deleteAssetConfirm', { name: asset.assetName }))) {
            assets = await deleteAssetLocal(projectId, assets, asset.id);
            if (uiState.isBackendConnected && project) {
                try {
                    const srv = resolveServerUrl();
                    await deleteAsset(srv, asset.id);
                } catch {}
            }
        }
    }

    async function handleUploadFiles(uploadedFiles: File[]) {
        let uploadedLocally = false;
        if (!uiState.isBackendConnected) {
            uploadedLocally = true;
        } else if (project) {
            isUploading = true;
            try {
                const srv = resolveServerUrl();
                let ok = 0;
                for (const f of uploadedFiles) {
                    const res = await uploadDocument(srv, project.id, f);
                    if (res) ok++;
                }
                if (ok > 0) {
                    documents = await fetchDocuments(srv, project.id);
                    activities = await fetchActivities(srv, project.id);
                } else {
                    uploadedLocally = true;
                }
            } catch (err) {
                uploadedLocally = true;
            } finally {
                isUploading = false;
            }
        } else {
            uploadedLocally = true;
        }

        if (uploadedLocally && projectId) {
            await uploadFilesLocal(projectId, uploadedFiles);
        }
    }

    function handleOpenFile(fileItem: any) {
        // Locked local files: ask for the PIN first, then open the document.
        if (!uiState.isBackendConnected && matchedProject && projectId) {
            const target = matchedProject.files.find(f => f.name === fileItem.name);
            if (target && isFileLocked(target) && !getUnlockedFile(projectId, fileItem.name)) {
                lockTargetName = fileItem.name;
                lockError = "";
                lockPin = "";
                lockMode = "open";
                pendingOpenFile = fileItem;
                showLockPinModal = true;
                return;
            }
        }

        // Remote non-PDF documents: open in the system's external viewer.
        if (fileItem.url && fileItem.type !== "PDF") {
            import("@tauri-apps/plugin-opener").then(({ openUrl }) =>
                openUrl(fileItem.url).catch(() => {
                    window.open(fileItem.url, "_blank");
                }),
            );
            return;
        }

        if (projectId) {
            openPage("procurement", {
                tabId: `preview-${projectId}-${fileItem.name}`,
                path: `/procurement?id=${projectId}&previewFile=${encodeURIComponent(fileItem.name)}`,
                title: fileItem.name,
            });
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

    function findFileUrl(fileItem: any): string | null {
        if (fileItem.url) return fileItem.url;
        const doc = documents.find(d => d.id === fileItem.id);
        return doc?.url || null;
    }

    async function handleShareFile(fileItem: any) {
        const fullFile = matchedProject?.files?.find(f => f.name === fileItem.name) || fileItem;
        await documentActionStore.shareDocument(fullFile);
        const meta = documentActionStore.response.meta;
        if (meta?.message) {
            showToast(meta.message, meta.status === "error" ? "error" : "success");
        }
    }

    async function handlePrintFile(fileItem: any) {
        const fullFile = matchedProject?.files?.find(f => f.name === fileItem.name) || fileItem;
        await documentActionStore.printDocument(fullFile);
        const meta = documentActionStore.response.meta;
        if (meta?.message && meta.status === "error") {
            showToast(meta.message, "error");
        }
    }

    async function handleDeleteFile(fileItem: any) {
        if (!(await askConfirm(`Hapus dokumen "${fileItem.name}"?`))) return;
        if (!uiState.isBackendConnected) {
            await deleteFileLocal(projectId, fileItem.name);
            return;
        }
        if (!project) return;
        const srv = resolveServerUrl();
        await deleteDocument(srv, fileItem.id);
        documents = documents.filter((d) => d.id !== fileItem.id);
        activities = await fetchActivities(srv, project.id);
    }

    async function handleTogglePin(fileItem: any) {
        if (!uiState.isBackendConnected) {
            if (!matchedProject || !projectId) return;
            const target = matchedProject.files.find(f => f.name === fileItem.name);
            if (!target) return;

            // Both locking (set a PIN) and unpinning (remove the PIN) need the
            // PIN dialog; what happens on confirm depends on the current state.
            lockTargetName = fileItem.name;
            lockError = "";
            lockPin = "";
            lockMode = isFileLocked(target) ? "unpin" : "lock";
            pendingOpenFile = null;
            showLockPinModal = true;
            return;
        }
    }

    // Confirm the PIN: open (decrypt for viewing), lock (set a PIN) or unpin.
    async function confirmLock() {
        if (!projectId || !matchedProject || !lockTargetName) return;
        if (!isValidPin(lockPin)) { lockError = t('procurement.pinMust6'); return; }
        const target = matchedProject.files.find(f => f.name === lockTargetName);
        if (!target) return;
        const mode = lockMode;
        lockBusy = true;
        lockError = "";
        try {
            if (mode === "open") {
                // View the locked file: decrypt and cache the plaintext only.
                const unlocked = await unlockFileAction(projectId, target, lockPin);
                Object.assign(target, unlocked);
            } else if (mode === "unpin") {
                // Remove the PIN: restore plaintext and drop the encryption.
                const unlocked = await removePinAction(projectId, target, lockPin);
                Object.assign(target, unlocked);
                forgetUnlockedFile(projectId, target.name);
            } else {
                const locked = await lockFileAction(projectId, target, lockPin);
                Object.assign(target, locked);
            }
            projectsState.projects = [...projectsState.projects];
            await saveLocalExtras(projectId);
            await saveAssets(projectId, assets);
            showLockPinModal = false;
            lockTargetName = null;
            lockPin = "";
            showToast(mode === "unpin" ? t('docViewer.pinUnlinkShort') : mode === "lock" ? t('docViewer.pinLocked') : t('docViewer.pinUnlocked'), "success");
            if (pendingOpenFile) {
                const next = pendingOpenFile;
                pendingOpenFile = null;
                handleOpenFile(next);
            }
        } catch (e) {
            lockError = mode === "lock"
                ? t('procurement.lockFileFailed')
                : t('procurement.pinWrong');
            lockPin = "";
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
    const lockTarget = $derived(lockTargetName && matchedProject
        ? matchedProject.files.find(f => f.name === lockTargetName) || null
        : null);
    let pendingOpenFile = $state<any>(null); // file to open after successful unlock
    let lockMode = $state<"open" | "lock" | "unpin">("lock");
    let showLockPinModal = $state(false);
    let lockPin = $state("");
    let lockError = $state("");
    let lockBusy = $state(false);

    function handlePinKeydown(e: KeyboardEvent) {
        if (!showLockPinModal) return;
        if (e.key >= "0" && e.key <= "9") {
            e.preventDefault();
            if (lockPin.length < 6) {
                lockPin += e.key;
                lockError = "";
            }
        } else if (e.key === "Backspace") {
            e.preventDefault();
            lockPin = lockPin.slice(0, -1);
            lockError = "";
        } else if (e.key === "Enter") {
            e.preventDefault();
            if (lockPin.length === 6 && !lockBusy) {
                confirmLock();
            }
        }
    }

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
        newEventTitle = eventItem.title || "";
        newEventDate = (eventItem.year && eventItem.month && eventItem.day)
            ? `${eventItem.year}-${String(eventItem.month).padStart(2, '0')}-${String(eventItem.day).padStart(2, '0')}`
            : new Date().toISOString().split('T')[0];
        newEventTime = eventItem.startTime || "09:00";
        newEventDesc = eventItem.description || "";
        newEventLocation = eventItem.location || "";
        showAddEventModal = true;
    }

    async function submitAddEvent() {
        if (!newEventTitle.trim() || !newEventDate) return;
        const ok = await submitEventLocal(projectId, {
            title: newEventTitle,
            dateStr: newEventDate,
            time: newEventTime,
            desc: newEventDesc,
            location: newEventLocation
        }, editingEvent);
        if (!ok) {
            showToast(t('fileUploader.noLocalProject'), "error");
            return;
        }
        showAddEventModal = false;
        editingEvent = null;
    }

    let isPrinting = $state(false);
    let toastMessage = $state("");
    let toastType: "info" | "success" | "error" = $state("success");
    let toastTimer: ReturnType<typeof setTimeout> | undefined;

    function showToast(message: string, type: "info" | "success" | "error" = "success") {
        toastMessage = message;
        toastType = type;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => (toastMessage = ""), 2600);
    }

    async function copyToClipboard(text: string): Promise<boolean> {
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
                return true;
            }
        } catch { /* fall back below */ }
        try {
            const ta = document.createElement("textarea");
            ta.value = text;
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            const ok = document.execCommand("copy");
            document.body.removeChild(ta);
            return ok;
        } catch {
            return false;
        }
    }

    async function dlReport() {
        if (!project) return;
        isPrinting = true;
        await tick();
        document.body.classList.add("print-mode");
        await tick();
        try {
            window.print();
        } finally {
            document.body.classList.remove("print-mode");
            isPrinting = false;
        }
    }

    async function shareProject() {
        if (!project) return;
        const officerPhone = typeof project.officer?.phone === "string"
            ? project.officer.phone
            : (project.officer?.phone as any)?.censored || "";
        const officerEmail = typeof project.officer?.email === "string"
            ? project.officer.email
            : (project.officer?.email as any)?.censored || "";
        const text = [
            `${project.code || project.id} - ${project.name}`,
            `Perusahaan Pelaksana: ${project.client?.name || "-"}`,
            `Pemberi Tugas: ${project.serviceProvider || "-"}`,
            `Status: ${project.status} (${project.progress ?? 0}%)`,
            `${t('procurement.budget')}: ${project.currency || "IDR"} ${Number(project.budget || 0).toLocaleString(getLocaleTag())}`,
            `Deadline: ${project.deadline || "-"}`,
            `Pejabat: ${project.officer?.name || "-"}${officerEmail ? ` (${officerEmail})` : ""}`,
        ].join("\n");
        const ok = await copyToClipboard(text);
        showToast(ok ? t('common.copied') : t('common.copyFailed'), ok ? "success" : "error");
    }
</script>

<div class="flex flex-col h-full w-full p-6 animate-up overflow-auto" data-testid="procurement-detail-scroll" oncontextmenu={handleDetailContextMenu} role="region" bind:this={scrollContainer} onscroll={handleDetailScroll}>
    <!-- Back -->
    <button onclick={goBack} class="flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-[calc(12px*var(--text-scale))] font-extrabold border border-(--glass-border) bg-(--bg-card) text-(--text-dim) hover:text-(--accent) hover:bg-(--accent-dim) cursor-pointer transition-colors self-start mb-4">
        <ArrowLeft size={16} stroke-width={2.5} />
        {t('common.back')}
    </button>

    {#if project}
    <!-- Header -->
    <div class="flex items-start justify-between gap-4">
        <div class="flex flex-col gap-2">
            <h1 class="text-[calc(22px*var(--text-scale))] font-black text-(--text-main) tracking-tight m-0">{project.name}</h1>
            <div class="flex items-center gap-2 flex-wrap">
                <span class="px-3 py-1 rounded-[8px] text-[calc(11px*var(--text-scale))] font-extrabold uppercase border" style="background:{sc(project.status)}20;color:{sc(project.status)};border-color:{sc(project.status)}30">{project.status}</span>
                <span class="px-3 py-1 rounded-[8px] text-[calc(11px*var(--text-scale))] font-extrabold uppercase border" style="background:{pc(project.priority)}20;color:{pc(project.priority)};border-color:{pc(project.priority)}30">{project.priority}</span>
                {#if project.category}
                    <span class="px-3 py-1 rounded-[8px] text-[calc(11px*var(--text-scale))] font-extrabold uppercase border bg-(--bg-card) text-(--text-dim) border-(--glass-border)">{project.category}</span>
                {/if}
                {#if project.progress != null}
                    <span class="px-3 py-1 rounded-[8px] text-[calc(11px*var(--text-scale))] font-extrabold border bg-(--accent-dim) text-(--accent) border-(--accent)30">{project.progress}%</span>
                {/if}
                <span class="text-[calc(12px*var(--text-scale))] font-bold text-(--text-dim)">{t('common.code')}: {project.code}</span>
            </div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
            <button onclick={() => showEditModal = true} class="flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-[calc(12px*var(--text-scale))] font-extrabold border border-(--glass-border) bg-(--bg-card) text-(--accent) hover:bg-(--accent-dim) cursor-pointer transition-colors"><Pencil size="14" /> {t('common.edit')}</button>
            <button onclick={shareProject} class="flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-[calc(12px*var(--text-scale))] font-extrabold border border-(--glass-border) bg-(--bg-card) text-(--text-dim) hover:text-(--accent) cursor-pointer transition-colors"><Share2 size="14" /> {t('common.share')}</button>
            <button onclick={dlReport} class="flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-[calc(12px*var(--text-scale))] font-extrabold border border-(--glass-border) bg-(--bg-card) text-(--text-dim) hover:text-(--accent) cursor-pointer transition-colors"><Printer size="14" /> {t('common.print')}</button>
        </div>
    </div>

    <!-- Content -->
    <div class="grid grid-cols-12 gap-4 w-full mt-5">
        <!-- Detail -->
        <div class="col-span-8 max-lg:col-span-12">
            <div class="glass-card p-5 rounded-[18px] flex flex-col gap-4">
                <h3 class="text-[calc(15px*var(--text-scale))] font-extrabold text-(--text-main) m-0">{t('procurement.detailProject')}</h3>
                <p class="text-[calc(13px*var(--text-scale))] text-(--text-muted) leading-relaxed m-0">{project.description || t('procurement.noDescription')}</p>
                <div class="flex flex-col gap-1.5">
                    <span class="text-[calc(10px*var(--text-scale))] font-extrabold text-(--text-dim) uppercase">Ubah Status</span>
                    <div class="flex flex-wrap gap-1.5">
                        {#each statusOptions as option}
                            {@const active = project.status === option}
                            <button
                                type="button"
                                onclick={() => changeStatus(option)}
                                disabled={statusBusy || active}
                                aria-pressed={active}
                                title={active ? `Status saat ini: ${option}` : `Ubah status ke ${option}`}
                                class="px-3 py-1 rounded-[8px] text-[calc(11px*var(--text-scale))] font-extrabold uppercase border transition-colors disabled:cursor-default enabled:cursor-pointer enabled:hover:opacity-80"
                                style={active
                                    ? `background:${sc(option)}20;color:${sc(option)};border-color:${sc(option)}30`
                                    : 'background:transparent;color:var(--text-dim);border-color:var(--glass-border)'}
                            >{option}</button>
                        {/each}
                    </div>
                </div>
                {#if project.serviceProvider}
                    <div class="flex items-center justify-between">
                        <span class="text-[calc(12px*var(--text-scale))] font-extrabold text-(--text-dim) uppercase tracking-[0.06em]">Pemberi Tugas</span>
                        <span class="text-[calc(13px*var(--text-scale))] font-extrabold text-(--text-main)">{project.serviceProvider}</span>
                    </div>
                {/if}
                <div class="bg-(--bg-card) p-3 rounded-[12px]">
                    <span class="text-[calc(10px*var(--text-scale))] font-extrabold text-(--text-dim) uppercase block">{t('procurement.budgetLabel')}</span>
                    <span class="text-[calc(14px*var(--text-scale))] font-extrabold text-(--text-main) mt-1 block">{project.currency || "IDR"} {Number(project.budget).toLocaleString(getLocaleTag())}</span>
                </div>
                <div class="flex items-center justify-between">
                    <span class="text-[calc(12px*var(--text-scale))] font-extrabold text-(--text-dim) uppercase tracking-[0.06em]">{t('procurement.startDate')}</span>
                    <span class="text-[calc(13px*var(--text-scale))] font-extrabold text-(--text-main)">{project.startDate || "-"}</span>
                </div>
                <div class="flex items-center justify-between">
                    <span class="text-[calc(12px*var(--text-scale))] font-extrabold text-(--text-dim) uppercase tracking-[0.06em]">{t('procurement.deadlineLabel')}</span>
                    <span class="text-[calc(13px*var(--text-scale))] font-extrabold text-(--text-main)">{project.deadline || "-"}</span>
                </div>
                {#if project.location}
                    <div class="flex items-center justify-between">
                        <span class="text-[calc(12px*var(--text-scale))] font-extrabold text-(--text-dim) uppercase tracking-[0.06em]">{t('procurement.location')}</span>
                        <span class="text-[calc(13px*var(--text-scale))] font-extrabold text-(--text-main)">{project.location}</span>
                    </div>
                {/if}
                {#if project.notes}
                    <div class="bg-(--bg-card) p-3 rounded-[12px] flex flex-col gap-1">
                        <span class="text-[calc(10px*var(--text-scale))] font-extrabold text-(--text-dim) uppercase">{t('procurement.notes')}</span>
                        <span class="text-[calc(12.5px*var(--text-scale))] font-semibold text-(--text-main) leading-relaxed">{project.notes}</span>
                    </div>
                {/if}
            </div>
        </div>

        <!-- Pejabat -->
        <div class="col-span-4 max-lg:col-span-12">
            <div class="glass-card p-5 rounded-[18px] flex flex-col gap-4 items-center text-center">
                <h3
                    class="text-[calc(12px*var(--text-scale))] font-extrabold text-(--text-dim) uppercase tracking-wider m-0 self-start"
                >
                    {t('procurement.officerTitle')}
                </h3>
                {#if project.officer}
                    <div
                        class="w-[64px] h-[64px] rounded-full bg-(--accent)/10 flex items-center justify-center mt-2"
                    >
                        <span class="text-[calc(20px*var(--text-scale))] font-black text-(--accent)"
                            >{project.officer.name.charAt(0)}</span
                        >
                    </div>
                    <div class="text-[calc(16px*var(--text-scale))] font-black text-(--text-main) mt-1">
                        {project.officer.name}
                    </div>
                    <div class="text-[calc(13px*var(--text-scale))] font-bold text-(--text-dim)">
                        {project.officer.title || "-"}
                    </div>
                    <div class="flex items-center justify-center gap-3 mt-1">
                        {#if project.officer.phone?.censored}
                            <SocialButton
                                href="tel:{project.officer.phone.censored}"
                                title={t('procurement.officerPhoneTitle', { name: project.officer.name })}
                            >
                                <Phone size="18" />
                            </SocialButton>
                        {/if}
                        {#if project.officer.email?.censored}
                            <SocialButton
                                href="mailto:{project.officer.email.censored}"
                                title={t('procurement.officerEmailTitle', { name: project.officer.name })}
                            >
                                <Mail size="18" />
                            </SocialButton>
                        {/if}
                    </div>
                {:else}
                    <p class="text-[calc(13px*var(--text-scale))] text-(--text-dim) m-0">
                        {t('procurement.noOfficer')}
                    </p>
                {/if}
                <div
                    class="flex items-center justify-between mt-2 pt-2 border-t border-(--glass-border) w-full"
                >
                    <span class="text-[calc(11px*var(--text-scale))] font-bold text-(--text-dim)"
                        >{t('procurement.implementingCompany')}</span
                    >
                    <span
                        class="text-[calc(12px*var(--text-scale))] font-extrabold text-(--text-main)"
                        >{project.company?.name || project.client?.name || companiesState.getCompanyName(project.companyId || project.clientId, "-")}</span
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
                onShareFile={handleShareFile}
                onPrintFile={handlePrintFile}
                onDeleteFile={handleDeleteFile}
            />
        </div>

        <!-- Tasks (6/12) -->
        <div class="col-span-6 max-lg:col-span-12">
            <TaskList
                tasks={taskItems}
                onToggle={handleToggleTask}
                onAddTask={openAddTask}
                onContextMenu={handleTaskContextMenu}
            />
        </div>

        <!-- Assets (6/12) -->
        <div class="col-span-6 max-lg:col-span-12">
            <AssetList
                {assets}
                onAddAsset={openAddAsset}
                onEditAsset={openEditAsset}
                onDeleteAsset={handleDeleteAsset}
            />
        </div>

        <!-- Events (6/12) -->
        <div class="col-span-6 max-lg:col-span-12">
            <EventList
                {events}
                onAddFollowUp={openAddEvent}
                onEditEvent={openEditEvent}
                onDeleteEvent={handleDeleteEvent}
                onContextMenu={handleEventContextMenu}
            />
        </div>

        <!-- Activities Timeline (6/12) -->
        <div class="col-span-6 max-lg:col-span-12">
            <TimelineFeed
                activities={activityItems}
            />
        </div>
    </div>

    <!-- Printable report (only visible in print mode) -->
    <div class="print-report">
        <h1>{project.name}</h1>
        <p class="print-code">{project.code || project.id}</p>
        <table>
            <tbody>
            <tr>
                <th>Status</th>
                <td>{project.status} ({project.progress ?? 0}%)</td>
                <th>Prioritas</th>
                <td>{project.priority}</td>
            </tr>
            <tr>
                <th>{t('procurement.implementingCompany')}</th>
                <td>{project.client?.name || "-"}</td>
                <th>{t('procurement.officerTitle')}</th>
                <td>{project.officer?.name || "-"}{project.officer?.title ? ` — ${project.officer.title}` : ""}</td>
            </tr>
            <tr>
                <th>Pemberi Tugas</th>
                <td>{project.serviceProvider || "-"}</td>
                <th>{t('procurement.budgetLabel')}</th>
                <td>{project.currency || "IDR"} {Number(project.budget || 0).toLocaleString(getLocaleTag())}</td>
            </tr>
            <tr>
                <th>{t('procurement.startDate')}</th>
                <td>{project.startDate || "-"}</td>
                <th>{t('procurement.deadlineLabel')}</th>
                <td>{project.deadline || "-"}</td>
            </tr>
            <tr>
                <th>{t('procurement.location')}</th>
                <td>{project.location || "-"}</td>
                <th>{t('common.code')}</th>
                <td>{project.code || "-"}</td>
            </tr>
            </tbody>
        </table>
        <h3>{t('procurement.detailProject')}</h3>
        <p class="print-desc">{project.description || t('procurement.noDescription')}</p>
        {#if taskItems.length > 0}
            <h3>Tasks</h3>
            <ul>
                {#each taskItems as task}
                    <li>{task.completed ? "☑" : "☐"} {task.name}</li>
                {/each}
            </ul>
        {/if}
        {#if assets.length > 0}
            <h3>Aset</h3>
            <ul>
                {#each assets as asset}
                    <li>{asset.assetName}{asset.quantity != null ? ` — ${asset.quantity} ${asset.unit || "unit"}` : ""}</li>
                {/each}
            </ul>
        {/if}
        {#if activityItems.length > 0}
            <h3>Riwayat Aktivitas</h3>
            <ul>
                {#each activityItems.slice(0, 10) as act}
                    <li><strong>{act.date}</strong> — {act.title}</li>
                {/each}
            </ul>
        {/if}
    </div>
    {/if}
</div>

<Modal
    bind:open={showAddEventModal}
    title={editingEvent ? t('events.edit') : t('events.add')}
    subtitle={editingEvent ? t('events.editSubtitle') : t('events.addSubtitle')}
    maxWidth="480px"
>
    {#snippet children()}
        <div class="flex flex-col gap-4">
            <Input
                bind:value={newEventTitle}
                label={t('events.titleLabel')}
                placeholder={t('events.formTitlePlaceholder')}
            />
            <div class="flex gap-4">
                <div class="flex-1">
                    <DateTimePicker
                        mode="date"
                        bind:value={newEventDate}
                        label={t('events.dateLabel')}
                    />
                </div>
                <div class="w-1/3">
                    <DateTimePicker
                        mode="time"
                        bind:value={newEventTime}
                        label={t('events.timeLabel')}
                        align="right"
                    />
                </div>
            </div>
            <Input
                bind:value={newEventLocation}
                label={t('events.locationLabel')}
                placeholder={t('events.locationPlaceholder')}
            />
            <Textarea
                bind:value={newEventDesc}
                label={t('events.descriptionLabel')}
                placeholder={t('events.descriptionPlaceholder')}
                rows={3}
            />
            <div class="flex justify-end gap-2.5 mt-2">
                <Button variant="secondary" onclick={() => (showAddEventModal = false)}>{t('common.cancel')}</Button>
                <Button variant="primary" onclick={submitAddEvent}>{t('common.save')}</Button>
            </div>
        </div>
    {/snippet}
</Modal>

<ProcurementFormModal bind:show={showEditModal} editProcurement={project} onClose={() => showEditModal = false} onSaved={onUpdated} />
<RemoveProcurement {fetchStore} onDeleted={goBack} />
<MilestoneModal bind:show={showMilestoneModal} milestone={editingMilestone} onClose={() => { showMilestoneModal = false; editingMilestone = null; }} onSave={handleAddMilestone} />
<AssetModal bind:show={showAssetModal} asset={editingAsset} onClose={() => { showAssetModal = false; editingAsset = null; }} onSave={handleAddAsset} />

<svelte:window onkeydown={handlePinKeydown} />

<!-- File lock PIN modal -->
<Modal
    bind:open={showLockPinModal}
    title={lockMode === "open" ? "Buka Berkas" : lockMode === "unpin" ? "Lepas Pin Berkas" : "Kunci Berkas"}
    subtitle={lockMode === "open"
        ? "Masukkan PIN 6 digit untuk membuka berkas ini."
        : lockMode === "unpin"
            ? "Masukkan PIN 6 digit untuk melepas pin berkas ini."
            : "Buat PIN 6 digit untuk melindungi berkas ini."}
    maxWidth="340px"
    onClose={() => { showLockPinModal = false; lockTargetName = null; lockPin = ""; lockError = ""; }}
>
    {#snippet children()}
        <div class="flex flex-col items-center gap-4">
            <div class="flex gap-3">
                {#each Array(6) as _, i}
                    <div class="w-[14px] h-[14px] rounded-full border-2 border-(--glass-border)" class:bg-(--accent)!={lockPin[i]} class:border-(--accent)!={lockPin[i]}></div>
                {/each}
            </div>{#if lockError}<p class="text-[calc(12px*var(--text-scale))] font-bold text-(--color-danger) m-0">{lockError}</p>{/if}
            <div class="grid grid-cols-3 gap-2.5 w-full">
                {#each ["1","2","3","4","5","6","7","8","9"] as d}
                    <button onclick={() => { if (lockPin.length < 6) lockPin += d; lockError = ""; }} class="p-3 rounded-[12px] bg-(--bg-card) text-(--text-main) text-[calc(18px*var(--text-scale))] font-extrabold border-none cursor-pointer hover:bg-(--accent)/10 transition-colors">{d}</button>
                {/each}
                <button onclick={() => lockPin = lockPin.slice(0, -1)} aria-label={t('procurement.clearNumber')} title={t('common.delete')} class="p-3 rounded-[12px] bg-(--bg-card) text-(--text-dim) font-extrabold border-none cursor-pointer hover:bg-(--accent)/10 transition-colors flex items-center justify-center">
                    <Delete size={16} stroke-width={2.5} />
                </button>
                <button onclick={() => { if (lockPin.length < 6) lockPin += "0"; lockError = ""; }} class="p-3 rounded-[12px] bg-(--bg-card) text-(--text-main) text-[calc(18px*var(--text-scale))] font-extrabold border-none cursor-pointer hover:bg-(--accent)/10 transition-colors">0</button>
                <button onclick={confirmLock} disabled={lockPin.length !== 6 || lockBusy} class="p-3 rounded-[12px] border-none bg-(--accent) text-white text-[calc(14px*var(--text-scale))] font-extrabold cursor-pointer disabled:opacity-30 hover:opacity-90 transition-opacity">{lockBusy ? "..." : 'OK'}</button>
            </div>
            <button class="text-[calc(12px*var(--text-scale))] font-bold text-(--text-dim) cursor-pointer bg-none border-none" onclick={() => { showLockPinModal = false; lockTargetName = null; lockPin = ""; lockError = ""; }}>{t('common.cancel')}</button>
        </div>
    {/snippet}
</Modal>

<Toast message={toastMessage} type={toastType} position="bottom-center" visible={!!toastMessage} />
