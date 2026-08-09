import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import {
  formatGraphqlUrl,
  getDeviceHeaders,
  enqueueAndSync,
  registerSyncMutation,
} from "@shared/utils/sync.util";
import { PROCUREMENT_ASSETS_QUERY } from "../../read/graphql/procurement-assets.graphql";
import { ADD_PROCUREMENT_ASSET_MUTATION } from "../graphql/add-procurement-asset.graphql";
import { UPDATE_PROCUREMENT_ASSET_MUTATION } from "../../edit/graphql/update-procurement-asset.graphql";
import { DELETE_PROCUREMENT_ASSET_MUTATION } from "../../remove/graphql/delete-procurement-asset.graphql";
import type {
  ProcurementAsset,
  CreateProcurementAssetInput,
  UpdateProcurementAssetInput,
} from "../types/procurement.type";

// Register mutations for offline queue processing
registerSyncMutation("procurement_asset", "create", ADD_PROCUREMENT_ASSET_MUTATION);
registerSyncMutation("procurement_asset", "update", UPDATE_PROCUREMENT_ASSET_MUTATION);
registerSyncMutation("procurement_asset", "delete", DELETE_PROCUREMENT_ASSET_MUTATION);

export async function fetchAssets(
  serverUrl: string,
  procurementId: string,
): Promise<ProcurementAsset[]> {
  if (!serverUrl || !procurementId) return [];
  const endpoint = formatGraphqlUrl(serverUrl);
  const headers = await getDeviceHeaders();
  const client = getApolloClient(endpoint, headers);
  try {
    const result = await client.query<any>({
      query: PROCUREMENT_ASSETS_QUERY,
      variables: { procurementId },
      fetchPolicy: "network-only",
      context: { headers },
    });
    return result.data?.procurementAssets ?? [];
  } catch {
    return [];
  }
}

export async function addAsset(
  serverUrl: string,
  procurementId: string,
  input: CreateProcurementAssetInput,
): Promise<ProcurementAsset | null> {
  if (!serverUrl || !procurementId) return null;

  // 1. Always save locally first (offline-first)
  await enqueueAndSync(
    "procurement_asset",
    "create",
    {
      procurementId,
      input: {
        assetName: input.assetName,
        specification: input.specification || null,
        quantity: input.quantity ?? null,
        unit: input.unit || null,
      },
    },
    serverUrl,
  );

  // 2. Best-effort sync to backend
  try {
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);
    const result = await client.mutate<any>({
      mutation: ADD_PROCUREMENT_ASSET_MUTATION,
      variables: {
        procurementId,
        input: {
          assetName: input.assetName,
          specification: input.specification || null,
          quantity: input.quantity ?? null,
          unit: input.unit || null,
        },
      },
      context: { headers },
    });
    return result.data?.addProcurementAsset ?? null;
  } catch {
    return null;
  }
}

export async function updateAsset(
  serverUrl: string,
  id: string,
  input: UpdateProcurementAssetInput,
): Promise<ProcurementAsset | null> {
  if (!serverUrl || !id) return null;

  await enqueueAndSync(
    "procurement_asset",
    "update",
    { id, input },
    serverUrl,
  );

  try {
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);
    const result = await client.mutate<any>({
      mutation: UPDATE_PROCUREMENT_ASSET_MUTATION,
      variables: { id, input },
      context: { headers },
    });
    return result.data?.updateProcurementAsset ?? null;
  } catch (err) {
    console.error("updateAsset failed:", err);
    return null;
  }
}

export async function deleteAsset(serverUrl: string, id: string): Promise<boolean> {
  if (!serverUrl || !id) return false;

  await enqueueAndSync("procurement_asset", "delete", { id }, serverUrl);

  try {
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);
    const result = await client.mutate<any>({
      mutation: DELETE_PROCUREMENT_ASSET_MUTATION,
      variables: { id },
      context: { headers },
    });
    return result.data?.deleteProcurementAsset === true;
  } catch {
    return false;
  }
}
