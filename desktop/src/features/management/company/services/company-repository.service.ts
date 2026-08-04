import { invoke } from "@tauri-apps/api/core";
import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import {
  formatGraphqlUrl,
  getDeviceHeaders,
  syncMutation,
  registerSyncMutation,
  enqueueAndSync,
} from "@shared/utils/sync.util";
import { LIST_COMPANIES_QUERY } from "../graphql/list-companies.graphql";
import { GET_COMPANY_QUERY } from "../graphql/get-company.graphql";
import { CREATE_COMPANY_MUTATION } from "../graphql/create-company.graphql";
import { UPDATE_COMPANY_MUTATION } from "../graphql/update-company.graphql";
import { DELETE_COMPANY_MUTATION } from "../graphql/delete-company.graphql";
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
  return {
    id: cf.company.id,
    name: cf.company.name,
    code: cf.company.code || undefined,
    fullAddress: fullAddress || undefined,
    email: emailCon ? { id: String(emailCon.id), censored: emailCon.value, type: "Email" } : null,
    phone: phoneCon ? { id: String(phoneCon.id), censored: phoneCon.value, type: "Phone" } : null,
    fax: faxCon ? { id: String(faxCon.id), censored: faxCon.value, type: "Fax" } : null,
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
      country: c.country,
      description: c.description,
      logo: c.logo,
      tax_id: c.taxId,
    },
    locations,
    contacts,
  };
}

export async function saveCompanyLocal(input: CreateCompanyInput): Promise<Company | null> {
  try {
    const payload = {
      name: input.name,
      code: input.code || null,
      description: null,
      pic: null,
      status: "active",
      logo: null,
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
    console.warn("saveCompanyLocal failed:", e);
    return null;
  }
}

export async function updateCompanyLocal(id: string, input: UpdateCompanyInput): Promise<void> {
  try {
    const payload: any = {};
    if (input.name !== undefined) payload.name = input.name;
    if (input.code !== undefined) payload.code = input.code;
    if (input.fullAddress !== undefined) payload.fullAddress = input.fullAddress;
    if (input.email !== undefined) payload.email = input.email;
    if (input.phone !== undefined) payload.phone = input.phone;
    if (input.fax !== undefined) payload.fax = input.fax;
    await invoke("update_company", { id, payload });
  } catch (e) {
    console.warn("updateCompanyLocal failed:", e);
  }
}

export async function deleteCompanyLocal(id: string): Promise<void> {
  try {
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

/** Load from local DB first, then try backend in background */
export async function fetchCompanies(serverUrl: string): Promise<Company[]> {
  // 1. Load from local DB immediately
  const localData = await fetchCompaniesLocal();
  if (!serverUrl) return localData;

  // 2. Try backend in background
  const endpoint = formatGraphqlUrl(serverUrl);
  const headers = await getDeviceHeaders();
  const client = getApolloClient(endpoint, headers);

  try {
    const result = await client.query<ListCompaniesQueryData>({
      query: LIST_COMPANIES_QUERY,
      fetchPolicy: "network-only",
      context: { headers },
    });

    const remoteData: Company[] = result.data?.companies ?? [];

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
  // 1. Save to local SQLite first
  const localCompany = await saveCompanyLocal(input);
  if (!localCompany) throw new Error("Gagal menyimpan perusahaan ke penyimpanan lokal.");

  // 2. Queue sync to backend (fire-and-forget)
  if (serverUrl) {
    const { name, code, fullAddress, email, phone, fax } = localCompany;
    syncMutation<{ createCompany: Company }>(
      CREATE_COMPANY_MUTATION,
      {
        data: {
          name,
          code,
          fullAddress,
          email: email?.censored,
          phone: phone?.censored,
          fax: fax?.censored,
          industry: input.industry,
          city: input.city,
          country: input.country,
          status: input.status,
          description: input.description,
          logo: input.logo,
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
      { id, data: input },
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
