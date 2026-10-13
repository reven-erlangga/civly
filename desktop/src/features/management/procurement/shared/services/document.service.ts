import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import {
  formatGraphqlUrl,
  getDeviceHeaders,
  enqueueAndSync,
  registerSyncMutation,
} from "@shared/utils/sync.util";
import { generateIdempotencyKey } from "@shared/utils/sync/queue.util";
import { PROCUREMENT_DOCUMENTS_QUERY } from "../../read/graphql/procurement-documents.graphql";
import { DELETE_PROCUREMENT_DOCUMENT_MUTATION } from "../../remove/graphql/delete-procurement-document.graphql";

// Register mutations for offline queue processing
registerSyncMutation("procurement_document", "delete", DELETE_PROCUREMENT_DOCUMENT_MUTATION);

const REST_UPLOAD_PATH = "/api/upload";

export interface UploadResult {
  id: string;
  procurement_id: string;
  identity: string;
  url: string;
}

export interface ProcurementDocumentResult {
  id: string;
  procurementId: string;
  identity?: string;
  url: string;
  documentName?: string;
  fileSize?: number;
  mimeType?: string;
  createdAt?: string;
}

export async function fetchDocuments(
  serverUrl: string,
  procurementId: string,
): Promise<ProcurementDocumentResult[]> {
  if (!serverUrl || !procurementId) return [];
  const endpoint = formatGraphqlUrl(serverUrl);
  const headers = await getDeviceHeaders();
  const client = getApolloClient(endpoint, headers);
  try {
    const result = await client.query<any>({
      query: PROCUREMENT_DOCUMENTS_QUERY,
      variables: { procurementId },
      fetchPolicy: "network-only",
      context: { headers },
    });
    return result.data?.procurementDocuments ?? [];
  } catch {
    return [];
  }
}

export async function uploadDocument(
  serverUrl: string,
  procurementId: string,
  file: File,
  idempotencyKey: string = generateIdempotencyKey(),
): Promise<UploadResult | null> {
  const baseUrl = serverUrl.replace(/\/graphql\/?$/, "").replace(/\/+$/, "");
  const url = `${baseUrl}${REST_UPLOAD_PATH}`;

  const formData = new FormData();
  formData.append("procurement_id", procurementId);
  formData.append("file", file);

  try {
    // Idempotency-Key lets /api/upload dedup retries (network flake, user
    // re-click) so a retry never creates a duplicate document.
    const resp = await fetch(url, {
      method: "POST",
      body: formData,
      headers: { "Idempotency-Key": idempotencyKey },
    });
    if (!resp.ok) {
      const text = await resp.text().catch(() => "");
      console.error("Upload failed:", resp.status, text);
      return null;
    }
    return await resp.json();
  } catch (err) {
    console.error("Upload error:", err);
    return null;
  }
}

export async function deleteDocument(
  serverUrl: string,
  documentId: string,
): Promise<boolean> {
  if (!serverUrl || !documentId) return false;
  try {
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);
    const result = await client.mutate<any>({
      mutation: DELETE_PROCUREMENT_DOCUMENT_MUTATION,
      variables: { id: documentId },
      context: { headers },
    });
    return result.data?.deleteProcurementDocument === true;
  } catch (err) {
    await enqueueAndSync(
      "procurement_document",
      "delete",
      { id: documentId },
      serverUrl,
    );
    return false;
  }
}
