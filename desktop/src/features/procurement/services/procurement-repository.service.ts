import { getApolloClient } from "../../../shared/graphql/apollo-client.graphql";
import {
  formatGraphqlUrl,
  getDeviceHeaders,
} from "../../../shared/utils/sync.util";
import { LIST_PROCUREMENTS_QUERY } from "../graphql/list-procurements.graphql";
import { GET_PROCUREMENT_QUERY } from "../graphql/get-procurement.graphql";
import { CREATE_PROCUREMENT_MUTATION } from "../graphql/create-procurement.graphql";
import { UPDATE_PROCUREMENT_MUTATION } from "../graphql/update-procurement.graphql";
import type {
  Procurement,
  CreateProcurementInput,
  UpdateProcurementInput,
  ListProcurementsData,
  GetProcurementData,
  GetProcurementVariables,
  CreateProcurementData,
  CreateProcurementVariables,
  UpdateProcurementData,
  UpdateProcurementVariables,
} from "../types/procurement.type";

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

export async function fetchProcurements(
  serverUrl: string,
): Promise<Procurement[]> {
  if (!serverUrl) return [];
  const endpoint = formatGraphqlUrl(serverUrl);
  const headers = await getDeviceHeaders();
  const client = getApolloClient(endpoint, headers);

  try {
    const result = await client.query<ListProcurementsData>({
      query: LIST_PROCUREMENTS_QUERY,
      fetchPolicy: "network-only",
      context: { headers },
    });
    return result.data?.procurements ?? [];
  } catch (error) {
    throw normalizeError(error, endpoint);
  }
}

export async function fetchProcurementById(
  serverUrl: string,
  id: string,
): Promise<Procurement> {
  if (!serverUrl || !id)
    throw new Error("URL Server dan ID Proyek wajib diisi.");
  const endpoint = formatGraphqlUrl(serverUrl);
  const headers = await getDeviceHeaders();
  const client = getApolloClient(endpoint, headers);

  try {
    const result = await client.query<
      GetProcurementData,
      GetProcurementVariables
    >({
      query: GET_PROCUREMENT_QUERY,
      variables: { id },
      fetchPolicy: "network-only",
      context: { headers },
    });

    if (!result.data?.procurementDetail) {
      throw new Error("Proyek tidak ditemukan.");
    }
    return result.data.procurementDetail;
  } catch (error) {
    throw normalizeError(error, endpoint);
  }
}

export async function createProcurement(
  serverUrl: string,
  input: CreateProcurementInput,
): Promise<Procurement> {
  if (!serverUrl) throw new Error("URL Server wajib diisi.");
  const endpoint = formatGraphqlUrl(serverUrl);
  const headers = await getDeviceHeaders();
  const client = getApolloClient(endpoint, headers);

  try {
    const result = await client.mutate<
      CreateProcurementData,
      CreateProcurementVariables
    >({
      mutation: CREATE_PROCUREMENT_MUTATION,
      variables: { input },
      context: { headers },
    });

    const data = result.data?.createProcurement;
    if (!data) {
      throw new Error("Gagal membuat proyek.");
    }
    return data;
  } catch (error) {
    throw normalizeError(error, endpoint);
  }
}

export async function updateProcurement(
  serverUrl: string,
  id: string,
  input: UpdateProcurementInput,
): Promise<Procurement> {
  if (!serverUrl || !id)
    throw new Error("URL Server dan ID Proyek wajib diisi.");
  const endpoint = formatGraphqlUrl(serverUrl);
  const headers = await getDeviceHeaders();
  const client = getApolloClient(endpoint, headers);

  try {
    const result = await client.mutate<
      UpdateProcurementData,
      UpdateProcurementVariables
    >({
      mutation: UPDATE_PROCUREMENT_MUTATION,
      variables: { id, input },
      context: { headers },
    });

    const data = result.data?.updateProcurement;
    if (!data) {
      throw new Error("Gagal memperbarui proyek.");
    }
    return data;
  } catch (error) {
    throw normalizeError(error, endpoint);
  }
}
