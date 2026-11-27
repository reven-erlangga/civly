import type { FormStatus } from "@shared/type/response.type";

export interface ProcurementSummary {
  id: string;
  name: string;
  code: string;
  status: string;
}

export interface Contact {
  id: string;
  censored: string;
  encrypted?: string;
  type: string;
  createdAt?: string;
}

export interface Officer {
  id: string;
  name: string;
  title?: string;
  division?: string;
  emailContactId?: string;
  phoneContactId?: string;
  email?: Contact | null;
  phone?: Contact | null;
  nipIdentifierId?: string;
  createdAt?: string;
}

export interface Client {
  id: string;
  name: string;
  clientTypeId?: string;
  createdAt?: string;
}

export enum ProcurementPriority {
  Low = "Low",
  Medium = "Medium",
  High = "High",
}

export enum ProcurementStatus {
  Draft = "Draft",
  Active = "Active",
  Completed = "Completed",
  Cancelled = "Cancelled",
}

export interface Procurement {
  id: string;
  code: string;
  serviceProvider?: string;
  name: string;
  description?: string;
  budget: number;
  deadline?: string;
  startDate?: string;
  status: ProcurementStatus;
  priority: ProcurementPriority;
  category?: string;
  currency?: string;
  location?: string;
  progress?: number;
  officerId?: string;
  officer?: Officer | null;
  clientId?: string;
  client?: Client | null;
  companyId?: string;
  company?: { id: string; name: string; status?: string } | null;
  procurementTypeId?: string;
  procurementFormId?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateProcurementInput {
  name: string;
  description?: string;
  budget: number;
  deadline?: string;
  startDate?: string;
  priority?: ProcurementPriority;
  category?: string;
  currency?: string;
  location?: string;
  progress?: number;
  serviceProvider?: string;
  officerName?: string;
  officerTitle?: string;
  officerPhone?: string;
  officerEmail?: string;
  clientId?: string;
  companyId?: string;
}

export interface UpdateProcurementInput {
  name?: string;
  description?: string;
  budget?: number;
  deadline?: string;
  startDate?: string;
  priority?: ProcurementPriority;
  status?: ProcurementStatus;
  category?: string;
  currency?: string;
  location?: string;
  progress?: number;
  serviceProvider?: string;
  officerName?: string;
  officerTitle?: string;
  officerPhone?: string;
  officerEmail?: string;
  notes?: string;
  clientId?: string;
  companyId?: string;
}

// GraphQL response types
export interface ListProcurementsData {
  procurements: Procurement[];
}

export interface GetProcurementData {
  procurementDetail: Procurement;
}

export interface GetProcurementVariables {
  id: string;
}

export interface CreateProcurementData {
  createProcurement: Procurement;
}

export interface CreateProcurementVariables {
  input: CreateProcurementInput;
}

export interface UpdateProcurementData {
  updateProcurement: Procurement;
}

export interface UpdateProcurementVariables {
  id: string;
  input: UpdateProcurementInput;
}

export interface ProcurementMilestone {
  id: string;
  procurementId: string;
  name: string;
  description?: string;
  targetDate?: string;
  targetTime?: string;
  actualDate?: string;
  progress?: number;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProcurementAsset {
  id: string;
  procurementId: string;
  assetName: string;
  specification?: string;
  quantity?: number;
  unit?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateProcurementAssetInput {
  assetName: string;
  specification?: string;
  quantity?: number;
  unit?: string;
}

export interface UpdateProcurementAssetInput {
  assetName?: string;
  specification?: string;
  quantity?: number;
  unit?: string;
}

// Store state types
export interface ProcurementListState {
  data: Procurement[];
  selected: Procurement | null;
  meta: {
    loading: boolean;
    message: string;
    status: FormStatus;
  };
  error: string | null;
}

export interface ProcurementFormState {
  data: {
    id?: string;
    name: string;
    description: string;
    budget: number;
    deadline: string;
    startDate: string;
    priority: ProcurementPriority;
    category: string;
    currency: string;
    location: string;
    progress: number;
    serviceProvider: string;
    notes: string;
    clientId?: string;
    companyId?: string;
    // Officer fields
    officerName: string;
    officerTitle: string;
    officerPhone: string;
    officerEmail: string;
  };
  step: number;
  errors: Record<string, string>;
  status: FormStatus;
  message: string;
}
