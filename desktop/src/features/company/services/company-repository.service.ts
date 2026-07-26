import { getApolloClient } from "../../../shared/graphql/apollo-client.graphql";
import {
  formatGraphqlUrl,
  getDeviceHeaders,
} from "../../../shared/utils/sync.util";
import { LIST_COMPANIES_QUERY } from "../graphql/list-companies.graphql";
import { GET_COMPANY_QUERY } from "../graphql/get-company.graphql";
import { CREATE_COMPANY_MUTATION } from "../graphql/create-company.graphql";
import { UPDATE_COMPANY_MUTATION } from "../graphql/update-company.graphql";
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
} from "../types/company.type";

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

export async function fetchCompanies(serverUrl: string): Promise<Company[]> {
  if (!serverUrl) return [];
  const endpoint = formatGraphqlUrl(serverUrl);
  const headers = await getDeviceHeaders();
  const client = getApolloClient(endpoint, headers);

  try {
    const result = await client.query<ListCompaniesQueryData>({
      query: LIST_COMPANIES_QUERY,
      fetchPolicy: "network-only",
      context: { headers },
    });

    return result.data?.companies ?? [];
  } catch (error) {
    throw normalizeError(error, endpoint);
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

export async function createCompany(
  serverUrl: string,
  input: CreateCompanyInput,
): Promise<Company> {
  if (!serverUrl) throw new Error("URL Server wajib diisi.");
  const endpoint = formatGraphqlUrl(serverUrl);
  const headers = await getDeviceHeaders();
  const client = getApolloClient(endpoint, headers);

  try {
    const result = await client.mutate<
      CreateCompanyMutationData,
      CreateCompanyMutationVariables
    >({
      mutation: CREATE_COMPANY_MUTATION,
      variables: { data: input },
      context: { headers },
    });

    const data = result.data?.createCompany;
    if (!data) {
      throw new Error("Gagal membuat profil perusahaan.");
    }

    return data;
  } catch (error) {
    throw normalizeError(error, endpoint);
  }
}

export async function updateCompany(
  serverUrl: string,
  id: string,
  input: UpdateCompanyInput,
): Promise<Company> {
  if (!serverUrl || !id)
    throw new Error("URL Server dan ID Perusahaan wajib diisi.");
  const endpoint = formatGraphqlUrl(serverUrl);
  const headers = await getDeviceHeaders();
  const client = getApolloClient(endpoint, headers);

  try {
    const result = await client.mutate<
      UpdateCompanyMutationData,
      UpdateCompanyMutationVariables
    >({
      mutation: UPDATE_COMPANY_MUTATION,
      variables: { id, data: input },
      context: { headers },
    });

    const data = result.data?.updateCompany;
    if (!data) {
      throw new Error("Gagal memperbarui profil perusahaan.");
    }

    return data;
  } catch (error) {
    throw normalizeError(error, endpoint);
  }
}
