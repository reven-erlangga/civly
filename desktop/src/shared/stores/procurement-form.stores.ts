import { writable, get, derived } from "svelte/store";
import { t } from "$lib/utils/i18n";
import type {
  Procurement,
  ProcurementFormState,
  CreateProcurementInput,
  UpdateProcurementInput,
  ProcurementPriority,
} from "../../features/management/procurement/shared/types/procurement.type";
import {
  createProcurement,
  updateProcurement,
} from "../../features/management/procurement/shared/services/procurement-repository.service";
import { uiState } from "$lib/stores/ui/ui.svelte";
import { resolveServerUrl } from "@shared/utils/server-url.util";
import { FormStatus } from "@shared/type/response.type";
import { createProcurementFetchStore } from "../../features/management/procurement/read/stores/procurement-fetch.stores";

const initialState: ProcurementFormState = {
  data: {
    name: "",
    description: "",
    budget: 0,
    deadline: "",
    startDate: "",
    priority: "Medium" as ProcurementPriority,
    category: "",
    currency: "IDR",
    location: "",
    progress: 0,
    serviceProvider: "",
    notes: "",
    clientId: "",
    companyId: "",
    officerName: "",
    officerTitle: "",
    officerPhone: "",
    officerEmail: "",
  },
  step: 0,
  errors: {},
  status: FormStatus.idle,
  message: "",
};

/**
 * The progress input yields strings (and can be empty), but every consumer
 * expects a 0-100 number — Tauri rejects a string for `Option<f64>`, which
 * silently aborted the local update.
 */
function clampProgress(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.min(100, Math.max(0, Math.round(n)));
}

export function createProcurementFormStore() {
  const state = writable<ProcurementFormState>({ ...initialState });
  const fetchStore = createProcurementFetchStore();

  const data = derived(state, ($s) => $s.data);
  const step = derived(state, ($s) => $s.step);
  const errors = derived(state, ($s) => $s.errors);
  const status = derived(state, ($s) => $s.status);
  const message = derived(state, ($s) => $s.message);
  const isLoading = derived(state, ($s) => $s.status === FormStatus.loading);

  function startCreate() {
    state.set({ ...initialState });
  }

  function startEdit(procurement: Procurement) {
    state.set({
      data: {
        id: procurement.id,
        name: procurement.name,
        description: procurement.description || "",
        budget: procurement.budget,
        deadline: procurement.deadline || "",
        startDate: procurement.startDate || "",
        priority: procurement.priority,
        category: procurement.category || "",
        currency: procurement.currency || "IDR",
        location: procurement.location || "",
        progress: procurement.progress ?? 0,
        serviceProvider: procurement.serviceProvider || "",
        notes: procurement.notes || "",
        clientId: procurement.clientId || procurement.companyId || "",
        companyId: procurement.companyId || procurement.clientId || "",
        officerName: procurement.officer?.name || "",
        officerTitle: procurement.officer?.title || "",
        officerPhone: procurement.officer?.phone?.censored || "",
        officerEmail: procurement.officer?.email?.censored || "",
      },
      step: 0,
      errors: {},
      status: FormStatus.idle,
      message: "",
    });
  }

  function updateField(field: string, value: string | number) {
    state.update((curr) => ({
      ...curr,
      data: { ...curr.data, [field]: value },
      errors: { ...curr.errors, [field]: "" },
    }));
  }

  function nextStep(): boolean {
    const current = get(state);
    const errs: Record<string, string> = {};

    if (current.step === 0) {
      if (!current.data.name.trim()) errs["name"] = t('procurementForm.nameRequired');
    }
    if (current.step === 1) {
      if (current.data.budget <= 0) errs["budget"] = t('procurementForm.budgetRequired');
    }
    if (current.step === 2) {
      if (!current.data.officerName.trim())
        errs["officerName"] = t('procurementForm.officerNameRequired');
      if (!current.data.officerTitle.trim())
        errs["officerTitle"] = t('procurementForm.titleRequired');
    }

    if (Object.keys(errs).length > 0) {
      state.update((curr) => ({ ...curr, errors: errs }));
      return false;
    }

    state.update((curr) => ({ ...curr, step: curr.step + 1, errors: {} }));
    return true;
  }

  function prevStep() {
    state.update((curr) => ({
      ...curr,
      step: Math.max(0, curr.step - 1),
      errors: {},
    }));
  }

  async function submitForm(): Promise<Procurement | null> {
    const current = get(state);
    const isEditing = Boolean(current.data.id);

    // Validate all steps
    if (!current.data.name.trim()) {
      state.update((curr) => ({
        ...curr,
        step: 0,
        errors: { name: t('procurementForm.nameRequired') },
      }));
      return null;
    }
    if (current.data.budget <= 0) {
      state.update((curr) => ({
        ...curr,
        step: 1,
        errors: { budget: t('procurementForm.budgetRequired') },
      }));
      return null;
    }
    if (!current.data.officerName.trim() || !current.data.officerTitle.trim()) {
      state.update((curr) => ({
        ...curr,
        step: 2,
        errors: {
          officerName: !current.data.officerName.trim()
            ? t('procurementForm.officerNameRequired')
            : "",
          officerTitle: !current.data.officerTitle.trim()
            ? t('procurementForm.titleRequired')
            : "",
        },
      }));
      return null;
    }

    state.update((curr) => ({
      ...curr,
      status: FormStatus.loading,
      message: "Menyimpan pengadaan...",
    }));

    try {
      const serverUrl = resolveServerUrl();
      let result: Procurement;

      if (isEditing && current.data.id) {
        const input: UpdateProcurementInput = {
          name: current.data.name,
          description: current.data.description || undefined,
          budget: current.data.budget,
          deadline: current.data.deadline || undefined,
          startDate: current.data.startDate || undefined,
          priority: current.data.priority,
          category: current.data.category || undefined,
          currency: current.data.currency || undefined,
          location: current.data.location || undefined,
          progress: clampProgress(current.data.progress),
          serviceProvider: current.data.serviceProvider || undefined,
          clientId: current.data.clientId || current.data.companyId || undefined,
          companyId: current.data.companyId || current.data.clientId || undefined,
          officerName: current.data.officerName,
          officerTitle: current.data.officerTitle,
          officerPhone: current.data.officerPhone || undefined,
          officerEmail: current.data.officerEmail || undefined,
          notes: current.data.notes || undefined,
        };
        result = await updateProcurement(serverUrl, current.data.id, input);
        fetchStore.updateInList(result);
      } else {
        const input: CreateProcurementInput = {
          name: current.data.name,
          description: current.data.description || undefined,
          budget: current.data.budget,
          deadline: current.data.deadline || undefined,
          startDate: current.data.startDate || undefined,
          priority: current.data.priority,
          category: current.data.category || undefined,
          currency: current.data.currency || undefined,
          location: current.data.location || undefined,
          progress: clampProgress(current.data.progress),
          serviceProvider: current.data.serviceProvider || undefined,
          clientId: current.data.clientId || current.data.companyId || undefined,
          companyId: current.data.companyId || current.data.clientId || undefined,
          officerName: current.data.officerName,
          officerTitle: current.data.officerTitle,
          officerPhone: current.data.officerPhone || undefined,
          officerEmail: current.data.officerEmail || undefined,
        };
        result = await createProcurement(serverUrl, input);
        fetchStore.addToList(result);
      }

      fetchStore.setSelected(result);

      state.update((curr) => ({
        ...curr,
        status: FormStatus.success,
        message: isEditing
          ? t('procurementForm.updated')
          : t('procurementForm.created'),
      }));
      return result;
    } catch (error: any) {
      state.update((curr) => ({
        ...curr,
        status: FormStatus.error,
        message: error.message || t('procurementForm.saveFailed'),
      }));
      return null;
    }
  }

  function dismissAlert() {
    state.update((curr) => ({ ...curr, status: FormStatus.idle, message: "" }));
  }

  return {
    state,
    data,
    step,
    errors,
    status,
    message,
    isLoading,
    startCreate,
    startEdit,
    updateField,
    nextStep,
    prevStep,
    submitForm,
    dismissAlert,
  };
}
