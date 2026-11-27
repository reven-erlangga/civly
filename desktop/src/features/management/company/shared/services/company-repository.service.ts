import { invoke } from "@tauri-apps/api/core";
import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import {
  formatGraphqlUrl,
  getDeviceHeaders,
  syncMutation,
  registerSyncMutation,
  enqueueAndSync,
} from "@shared/utils/sync.util";
import { LIST_COMPANIES_QUERY } from "../../read/graphql/list-companies.graphql";
import { GET_COMPANY_QUERY } from "../../read/graphql/get-company.graphql";
import { CREATE_COMPANY_MUTATION } from "../../create/graphql/create-company.graphql";
import { UPDATE_COMPANY_MUTATION } from "../../edit/graphql/update-company.graphql";
import { DELETE_COMPANY_MUTATION } from "../../remove/graphql/delete-company.graphql";
import { UPLOAD_FILE_MUTATION } from "../graphql/upload-file.graphql";
import {
  isTauriRuntime,
  insertCompany,
  upsertCompany,
  findCompany,
  listCompanies,
  updateCompany as updateStoredCompany,
  removeCompany,
  toStoredFull,
  mapStoredToCompany,
  type StoredCompanyFull,
} from "./local-company-store.util";
import type {
  Company,
  CreateCompanyInput,
  UpdateCompanyInput,
  ListCompaniesQueryData,
  ListCompaniesQueryVariables,
  GetCompanyQueryData,
  GetCompanyQueryVariables,
  CreateCompanyMutationData,
  CreateCompanyMutationVariables,
  UpdateCompanyMutationData,
  UpdateCompanyMutationVariables,
  DeleteCompanyMutationData,
  DeleteCompanyMutationVariables
} from "../types/company.type";

// Register mutations for offline queue processing
registerSyncMutation("company", "create", CREATE_COMPANY_MUTATION);
registerSyncMutation("company", "update", UPDATE_COMPANY_MUTATION);
registerSyncMutation("company", "delete", DELETE_COMPANY_MUTATION);

function normalizeError(error: unknown, endpoint: string): Error {
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    if (
      msg.includes("failed to fetch") ||
      msg.includes("networkerror") ||
      msg.includes("network error") ||
      msg.includes("load error")
    ) {
      return new Error(
        `Tidak dapat terhubung ke server (${endpoint}). Pastikan server backend sudah berjalan.`,
      );
    }
    return error;
  }
  return new Error(String(error));
}

// ======================== LOCAL SQLITE (Tauri) ========================

export async function fetchCompaniesLocal(): Promise<Company[]> {
  // Browser build: no Tauri IPC, read the localStorage-backed table instead.
  if (!isTauriRuntime()) return listCompanies().map(mapStoredToCompany);

  try {
    const listFull = await invoke<any[]>("list_companies");
    return (listFull || []).map(mapCompanyFullToCompany);
  } catch (e) {
    console.warn("Failed to load companies from local DB:", e);
    return [];
  }
}

function mapCompanyFullToCompany(cf: any): Company {
  const emailCon = cf.contacts?.find((c: any) => (c.type || c.contact_type || "").toLowerCase() === "email");
  const phoneCon = cf.contacts?.find((c: any) => (c.type || c.contact_type || "").toLowerCase() === "phone");
  const faxCon = cf.contacts?.find((c: any) => (c.type || c.contact_type || "").toLowerCase() === "fax");
  const loc = cf.locations?.[0];
  const fullAddress = loc ? [loc.address_line1 || loc.addressLine1, loc.city].filter(Boolean).join(", ") : "";
  const c = cf.company || {};
  return {
    id: c.id,
    name: c.name,
    code: c.code || undefined,
    fullAddress: fullAddress || undefined,
    email: emailCon ? { id: String(emailCon.id), censored: emailCon.value, type: "Email" } : null,
    phone: phoneCon ? { id: String(phoneCon.id), censored: phoneCon.value, type: "Phone" } : null,
    fax: faxCon ? { id: String(faxCon.id), censored: faxCon.value, type: "Fax" } : null,
    website: c.website || undefined,
    industry: c.industry || undefined,
    city: c.city || undefined,
    province: c.province || undefined,
    country: c.country || undefined,
    postalCode: c.postal_code || c.postalCode || undefined,
    legalEntity: c.legal_entity || c.legalEntity || undefined,
    foundedYear: c.founded_year ?? c.foundedYear ?? undefined,
    employeesCount: c.employees_count ?? c.employeesCount ?? undefined,
    status: c.status || undefined,
    description: c.description || undefined,
    logo: c.logo || undefined,
    taxId: c.tax_id || c.taxId || undefined,
    createdAt: c.created_at || undefined,
    updatedAt: c.updated_at || undefined,
  };
}

function mapCompanyToCompanyPayload(c: Company): any {
  const contacts: any[] = [];
  if (c.email) contacts.push({ type: "Email", value: c.email.censored, encrypt: false, censored: true });
  if (c.phone) contacts.push({ type: "Phone", value: c.phone.censored, encrypt: false, censored: true });
  if (c.fax) contacts.push({ type: "Fax", value: c.fax.censored, encrypt: false, censored: true });
  const locations = c.fullAddress ? [{ addressLine1: c.fullAddress }] : [];
  return {
    company: {
      id: c.id,
      name: c.name,
      code: c.code,
      status: c.status || "active",
      industry: c.industry,
      city: c.city,
      province: c.province,
      country: c.country,
      postal_code: c.postalCode,
      legal_entity: c.legalEntity,
      founded_year: c.foundedYear != null ? Number(c.foundedYear) : undefined,
      employees_count: c.employeesCount != null ? Number(c.employeesCount) : undefined,
      description: c.description,
      logo: c.logo,
      tax_id: c.taxId,
    },
    locations,
    contacts,
  };
}

export async function saveCompanyLocal(input: CreateCompanyInput): Promise<Company | null> {
  // Browser build: persist to the localStorage-backed table (same shapes).
  if (!isTauriRuntime()) return mapStoredToCompany(insertCompany(toStoredFull(input)));

  try {
    const payload = {
      name: input.name,
      code: input.code || null,
      description: input.description || null,
      pic: null,
      status: input.status || "active",
      logo: input.logo || null,
      full_address: input.fullAddress || null,
      website: input.website || null,
      industry: input.industry || null,
      city: input.city || null,
      country: input.country || null,
      tax_id: input.taxId || null,
      province: input.province || null,
      postal_code: input.postalCode || null,
      legal_entity: input.legalEntity || null,
      founded_year: input.foundedYear != null ? Number(input.foundedYear) : null,
      employees_count: input.employeesCount != null ? Number(input.employeesCount) : null,
      locations: input.fullAddress ? [{ addressLine1: input.fullAddress }] : [],
      contacts: [
        ...(input.email ? [{ type: "Email", value: input.email, encrypt: false, censored: true }] : []),
        ...(input.phone ? [{ type: "Phone", value: input.phone, encrypt: false, censored: true }] : []),
        ...(input.fax ? [{ type: "Fax", value: input.fax, encrypt: false, censored: true }] : []),
      ],
    };
    const created = await invoke<any>("create_company", { payload });
    return created ? mapCompanyFullToCompany(created) : null;
  } catch (e) {
    // Surface the real cause instead of swallowing it — a generic message used
    // to hide everything from schema drift to storage failures.
    console.warn("saveCompanyLocal failed:", e);
    const reason = e instanceof Error ? e.message : String(e);
    throw new Error(`Gagal menyimpan ke penyimpanan lokal: ${reason}`);
  }
}

export async function updateCompanyLocal(id: string, input: UpdateCompanyInput): Promise<void> {
  try {
    // Browser build: rewrite the localStorage row directly.
    if (!isTauriRuntime()) {
      updateStoredCompany(id, input);
      return;
    }

    const payload: any = {};
    if (input.name !== undefined) payload.name = input.name;
    if (input.code !== undefined) payload.code = input.code;
    // `UpdateCompanyPayload` expects the snake_case column `full_address` —
    // a camelCase key used to be silently dropped by serde.
    if (input.fullAddress !== undefined) payload.full_address = input.fullAddress;
    if (input.website !== undefined) payload.website = input.website;
    if (input.industry !== undefined) payload.industry = input.industry;
    if (input.city !== undefined) payload.city = input.city;
    if (input.province !== undefined) payload.province = input.province;
    if (input.country !== undefined) payload.country = input.country;
    if (input.postalCode !== undefined) payload.postal_code = input.postalCode;
    if (input.legalEntity !== undefined) payload.legal_entity = input.legalEntity;
    if (input.foundedYear !== undefined) payload.founded_year = Number(input.foundedYear);
    if (input.employeesCount !== undefined) payload.employees_count = Number(input.employeesCount);
    if (input.status !== undefined) payload.status = input.status;
    if (input.description !== undefined) payload.description = input.description;
    if (input.logo !== undefined) payload.logo = input.logo;
    if (input.taxId !== undefined) payload.tax_id = input.taxId;
    // Contacts are a `Vec<CreateContactInput>` in Rust — email / phone / fax
    // used to be sent as top-level scalar fields and were silently ignored.
    const contacts: any[] = [];
    if (input.email !== undefined) contacts.push({ type: "Email", value: input.email ?? "", encrypt: false, censored: true });
    if (input.phone !== undefined) contacts.push({ type: "Phone", value: input.phone ?? "", encrypt: false, censored: true });
    if (input.fax !== undefined) contacts.push({ type: "Fax", value: input.fax ?? "", encrypt: false, censored: true });
    if (contacts.length > 0) payload.contacts = contacts;
    await invoke("update_company", { id, payload });
  } catch (e) {
    console.warn("updateCompanyLocal failed:", e);
  }
}

export async function deleteCompanyLocal(id: string): Promise<void> {
  try {
    if (!isTauriRuntime()) {
      removeCompany(id);
      return;
    }
    await invoke("delete_company", { id });
  } catch (e) {
    console.warn("deleteCompanyLocal failed:", e);
  }
}

export async function markCompanyStored(id: string): Promise<void> {
  try {
    await invoke("mark_company_stored", { id });
  } catch (e) {
    console.warn("mark_company_stored failed:", e);
  }
}

// ======================== BACKEND SYNC (GraphQL) ========================

/** Fetch companies from the backend only (no local read/write). */
export async function fetchCompaniesRemote(
  serverUrl: string,
): Promise<Company[]> {
  if (!serverUrl) return [];
  const endpoint = formatGraphqlUrl(serverUrl);
  const headers = await getDeviceHeaders();
  const client = getApolloClient(endpoint, headers);

  const result = await client.query<ListCompaniesQueryData>({
    query: LIST_COMPANIES_QUERY,
    fetchPolicy: "network-only",
    context: { headers },
  });

  return result.data?.companies ?? [];
}

/** Load from local DB first, then try backend in background */
export async function fetchCompanies(serverUrl: string): Promise<Company[]> {
  // 1. Load from local DB immediately
  const localData = await fetchCompaniesLocal();
  if (!serverUrl) return localData;

  // 2. Try backend in background
  try {
    const remoteData = await fetchCompaniesRemote(serverUrl);

    // Save to SQLite and merge
    for (const c of remoteData) {
      const payload = mapCompanyToCompanyPayload(c);
      await invoke("save_company_sync", { company: payload }).catch(() => {});
    }

    // Reload merged from SQLite
    return await fetchCompaniesLocal();
  } catch {
    return localData;
  }
}

export async function fetchCompanyById(
  serverUrl: string,
  id: string,
): Promise<Company> {
  if (!serverUrl || !id)
    throw new Error("URL Server dan ID Perusahaan wajib diisi.");
  const endpoint = formatGraphqlUrl(serverUrl);
  const headers = await getDeviceHeaders();
  const client = getApolloClient(endpoint, headers);

  try {
    const result = await client.query<
      GetCompanyQueryData,
      GetCompanyQueryVariables
    >({
      query: GET_COMPANY_QUERY,
      variables: { id },
      fetchPolicy: "network-only",
      context: { headers },
    });

    if (!result.data?.company) {
      throw new Error("Perusahaan tidak ditemukan.");
    }

    return result.data.company;
  } catch (error) {
    throw normalizeError(error, endpoint);
  }
}

/** Save to local SQLite FIRST, then queue sync to backend */
export async function createCompany(
  serverUrl: string,
  input: CreateCompanyInput,
): Promise<Company> {
  // 1. Save to local SQLite first — `saveCompanyLocal` already throws a message
  // that includes the underlying cause.
  const localCompany = await saveCompanyLocal(input);
  if (!localCompany) {
    throw new Error("Gagal menyimpan perusahaan ke penyimpanan lokal: hasil penyimpanan kosong.");
  }

  // 2. Queue sync to backend (fire-and-forget)
  if (serverUrl) {
    syncMutation<{ createCompany: Company }>(
      CREATE_COMPANY_MUTATION,
      {
        data: {
          name: input.name,
          code: input.code,
          fullAddress: input.fullAddress,
          // Raw values: the backend is the single censoring authority.
          // Sending pre-masked values used to double-mask and drop digits
          // (****4455 → ****55).
          email: input.email,
          phone: input.phone,
          fax: input.fax,
          industry: input.industry,
          city: input.city,
          province: input.province,
          country: input.country,
          postalCode: input.postalCode,
          legalEntity: input.legalEntity,
          foundedYear: input.foundedYear != null ? Number(input.foundedYear) : undefined,
          employeesCount: input.employeesCount != null ? Number(input.employeesCount) : undefined,
          status: input.status,
          description: input.description,
          logo: backendSafeLogo(input.logo),
          taxId: input.taxId,
        }
      },
      "company",
      "create",
      serverUrl
    ).then(result => {
      if (result.success && result.data?.createCompany) {
        const backendCompany = result.data.createCompany;
        // Reconcile: store the backend real-id copy and drop the temp-id row so
        // the DB doesn't accumulate a duplicate for every offline company once it syncs.
        const backendPayload = mapCompanyToCompanyPayload(backendCompany);
        invoke("save_company_sync", { company: backendPayload }).then(() => {
          deleteCompanyLocal(localCompany.id);
        }).catch(() => {});
      }
    }).catch(() => {});
  }

  return localCompany;
}

/** Update local SQLite FIRST, then queue sync */
export async function updateCompany(
  serverUrl: string,
  id: string,
  input: UpdateCompanyInput,
): Promise<Company> {
  // 1. Update local SQLite first
  await updateCompanyLocal(id, input);

  // 2. Queue sync to backend (fire-and-forget)
  if (serverUrl) {
    syncMutation<{ updateCompany: Company }>(
      UPDATE_COMPANY_MUTATION,
      { id, data: { ...input, logo: backendSafeLogo(input.logo) } },
      "company",
      "update",
      serverUrl
    ).then(result => {
      if (result.success && result.data?.updateCompany) {
        markCompanyStored(id);
      }
    }).catch(() => {});
  }

  // 3. Reload from local SQLite to get full Company shape (with Contact objects)
  try {
    const localFull = await invoke<any>("get_company", { id });
    if (localFull) return mapCompanyFullToCompany(localFull);
  } catch {}

  return { id, ...input } as unknown as Company;
}

/**
 * Only hosted URLs should be synced to the backend. Base64 data URLs (stored
 * locally when offline) are far too large for the backend `logo` column and
 * would make the sync mutation fail — they are simply skipped until the logo
 * is re-uploaded while online.
 */
function backendSafeLogo(logo?: string): string | undefined {
  if (!logo) return undefined;
  return /^(https?:\/\/)/i.test(logo) ? logo : undefined;
}

/**
 * Upload an image file to the backend (ImageKit) and return its public URL.
 * Used for company logos. Returns null on failure (caller falls back to base64).
 */
export async function uploadCompanyLogo(
  serverUrl: string,
  file: File,
): Promise<string | null> {
  if (!serverUrl) return null;
  try {
    const base64 = await fileToBase64(file);
    const dataUrl = base64.split(",")[1] || base64;
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);
    const result = await client.mutate<{
      uploadFile: { url?: string | null };
    }>({
      mutation: UPLOAD_FILE_MUTATION,
      variables: {
        input: {
          fileBase64: dataUrl,
          fileName: file.name,
          mimeType: file.type || "image/png",
        },
      },
      context: { headers },
    });
    return result.data?.uploadFile?.url || null;
  } catch (e) {
    console.warn("uploadCompanyLogo failed:", e);
    return null;
  }
}

/** Convert a File to a base64 data URL. */
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("Gagal membaca file."));
    reader.readAsDataURL(file);
  });
}

/** Delete from local SQLite FIRST, then queue sync */
export async function deleteCompanyRemote(
  serverUrl: string,
  id: string,
): Promise<boolean> {
  // 1. Delete from local SQLite first
  await deleteCompanyLocal(id);

  // 2. Queue sync to backend (fire-and-forget)
  if (serverUrl) {
    enqueueAndSync("company", "delete", { id }, serverUrl).catch(() => {});
  }
  return true;
}
