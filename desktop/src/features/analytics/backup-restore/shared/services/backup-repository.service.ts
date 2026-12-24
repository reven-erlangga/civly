import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import { t } from "$lib/utils/i18n";
import {
  formatGraphqlUrl,
  getDeviceHeaders,
} from "@shared/utils/sync.util";
import { LIST_BACKUPS_QUERY } from "../../read/graphql/list-backups.graphql";
import { TRIGGER_BACKUP_MUTATION } from "../../backup/graphql/trigger-backup.graphql";
import { RESTORE_BACKUP_MUTATION } from "../../restore/graphql/restore-backup.graphql";
import { DELETE_BACKUP_MUTATION } from "../../remove/graphql/delete-backup.graphql";
import type {
  Backup,
  ListBackupsQueryData,
  TriggerBackupMutationData,
  RestoreBackupMutationData,
  RestoreBackupMutationVariables,
  DeleteBackupMutationData,
  DeleteBackupMutationVariables,
} from "../types/backup.type";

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

export async function fetchBackups(serverUrl: string): Promise<Backup[]> {
  if (!serverUrl) return [];
  const endpoint = formatGraphqlUrl(serverUrl);
  const headers = await getDeviceHeaders();
  const client = getApolloClient(endpoint, headers);

  try {
    const result = await client.query<ListBackupsQueryData>({
      query: LIST_BACKUPS_QUERY,
      fetchPolicy: "network-only",
      context: { headers },
    });
    return result.data?.backups ?? [];
  } catch (error) {
    throw normalizeError(error, endpoint);
  }
}

export async function triggerBackup(serverUrl: string): Promise<Backup> {
  if (!serverUrl) throw new Error(t('common.serverUrlRequired'));
  const endpoint = formatGraphqlUrl(serverUrl);
  const headers = await getDeviceHeaders();
  const client = getApolloClient(endpoint, headers);

  try {
    const result = await client.mutate<TriggerBackupMutationData>({
      mutation: TRIGGER_BACKUP_MUTATION,
      context: { headers },
    });

    const data = result.data?.triggerBackup;
    if (!data) {
      throw new Error(t('backup.createFailed'));
    }
    return data;
  } catch (error) {
    throw normalizeError(error, endpoint);
  }
}

export async function restoreBackup(
  serverUrl: string,
  id: string,
): Promise<boolean> {
  if (!serverUrl || !id)
    throw new Error(t('backup.serverAndIdRequired'));
  const endpoint = formatGraphqlUrl(serverUrl);
  const headers = await getDeviceHeaders();
  const client = getApolloClient(endpoint, headers);

  try {
    const result = await client.mutate<
      RestoreBackupMutationData,
      RestoreBackupMutationVariables
    >({
      mutation: RESTORE_BACKUP_MUTATION,
      variables: { id },
      context: { headers },
    });

    const data = result.data?.restoreBackup;
    if (data === undefined || data === null) {
      throw new Error(t('backup.restoreFailed'));
    }
    return data;
  } catch (error) {
    throw normalizeError(error, endpoint);
  }
}

export async function deleteBackup(
  serverUrl: string,
  id: string,
): Promise<boolean> {
  if (!serverUrl || !id)
    throw new Error(t('backup.serverAndIdRequired'));
  const endpoint = formatGraphqlUrl(serverUrl);
  const headers = await getDeviceHeaders();
  const client = getApolloClient(endpoint, headers);

  try {
    const result = await client.mutate<
      DeleteBackupMutationData,
      DeleteBackupMutationVariables
    >({
      mutation: DELETE_BACKUP_MUTATION,
      variables: { id },
      context: { headers },
    });

    const data = result.data?.deleteBackup;
    if (data === undefined || data === null) {
      throw new Error(t('backup.deleteFailed'));
    }
    return data;
  } catch (error) {
    throw normalizeError(error, endpoint);
  }
}
