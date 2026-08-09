import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import {
  formatGraphqlUrl,
  getDeviceHeaders,
  enqueueAndSync,
  registerSyncMutation,
} from "@shared/utils/sync.util";
import { PROCUREMENT_MILESTONES_QUERY } from "../../read/graphql/procurement-milestones.graphql";
import { ADD_PROCUREMENT_MILESTONE_MUTATION } from "../graphql/add-procurement-milestone.graphql";
import { UPDATE_PROCUREMENT_MILESTONE_MUTATION } from "../../edit/graphql/update-procurement-milestone.graphql";
import { DELETE_PROCUREMENT_MILESTONE_MUTATION } from "../../remove/graphql/delete-procurement-milestone.graphql";
import { PROCUREMENT_ACTIVITIES_QUERY } from "../../read/graphql/procurement-activities.graphql";
import type { ProcurementMilestone } from "../types/procurement.type";

// Register mutations for offline queue processing
registerSyncMutation("procurement_milestone", "create", ADD_PROCUREMENT_MILESTONE_MUTATION);
registerSyncMutation("procurement_milestone", "update", UPDATE_PROCUREMENT_MILESTONE_MUTATION);
registerSyncMutation("procurement_milestone", "delete", DELETE_PROCUREMENT_MILESTONE_MUTATION);

export async function fetchMilestones(
  serverUrl: string,
  procurementId: string,
): Promise<ProcurementMilestone[]> {
  if (!serverUrl || !procurementId) return [];
  const endpoint = formatGraphqlUrl(serverUrl);
  const headers = await getDeviceHeaders();
  const client = getApolloClient(endpoint, headers);
  try {
    const result = await client.query<any>({
      query: PROCUREMENT_MILESTONES_QUERY,
      variables: { procurementId },
      fetchPolicy: "network-only",
      context: { headers },
    });
    return result.data?.procurementMilestones ?? [];
  } catch {
    return [];
  }
}

export async function addMilestone(
  serverUrl: string,
  procurementId: string,
  input: { name: string; description?: string | null; targetDate?: string | null },
): Promise<ProcurementMilestone | null> {
  if (!serverUrl) return null;

  // 1. Always save locally first (offline-first)
  await enqueueAndSync(
    "procurement_milestone",
    "create",
    {
      procurementId,
      input: {
        name: input.name,
        description: input.description || null,
        targetDate: input.targetDate || null,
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
      mutation: ADD_PROCUREMENT_MILESTONE_MUTATION,
      variables: {
        procurementId,
        input: {
          name: input.name,
          description: input.description || null,
          targetDate: input.targetDate || null,
        },
      },
      context: { headers },
    });
    return result.data?.addProcurementMilestone ?? null;
  } catch {
    return null;
  }
}

export async function toggleMilestone(
  serverUrl: string,
  id: string,
  currentStatus: string | undefined,
): Promise<boolean> {
  if (!serverUrl || !id) return false;
  const newStatus = currentStatus === "completed" ? "pending" : "completed";

  await enqueueAndSync(
    "procurement_milestone",
    "update",
    { id, input: { status: newStatus } },
    serverUrl,
  );

  try {
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);
    await client.mutate<any>({
      mutation: UPDATE_PROCUREMENT_MILESTONE_MUTATION,
      variables: { id, input: { status: newStatus } },
      context: { headers },
    });
    return true;
  } catch {
    return false;
  }
}

export async function updateMilestone(
  serverUrl: string,
  id: string,
  input: { name?: string; description?: string | null; targetDate?: string | null; status?: string },
): Promise<ProcurementMilestone | null> {
  if (!serverUrl || !id) return null;

  await enqueueAndSync(
    "procurement_milestone",
    "update",
    { id, input },
    serverUrl,
  );

  try {
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);
    const result = await client.mutate<any>({
      mutation: UPDATE_PROCUREMENT_MILESTONE_MUTATION,
      variables: { id, input },
      context: { headers },
    });
    return result.data?.updateProcurementMilestone ?? null;
  } catch (err) {
    console.error("updateMilestone failed:", err);
    return null;
  }
}

export async function deleteMilestone(
  serverUrl: string,
  id: string,
): Promise<boolean> {
  if (!serverUrl || !id) return false;

  await enqueueAndSync("procurement_milestone", "delete", { id }, serverUrl);

  try {
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);
    const result = await client.mutate<any>({
      mutation: DELETE_PROCUREMENT_MILESTONE_MUTATION,
      variables: { id },
      context: { headers },
    });
    return result.data?.deleteProcurementMilestone === true;
  } catch {
    return false;
  }
}

export interface Activity {
  id: string;
  entityId: string;
  entityType: string;
  action: string;
  description: string;
  createdAt: string;
}

export async function fetchActivities(
  serverUrl: string,
  procurementId: string,
): Promise<Activity[]> {
  if (!serverUrl || !procurementId) return [];
  const endpoint = formatGraphqlUrl(serverUrl);
  const headers = await getDeviceHeaders();
  const client = getApolloClient(endpoint, headers);
  try {
    const result = await client.query<any>({
      query: PROCUREMENT_ACTIVITIES_QUERY,
      variables: { procurementId },
      fetchPolicy: "network-only",
      context: { headers },
    });
    return result.data?.procurementActivities ?? [];
  } catch {
    return [];
  }
}
