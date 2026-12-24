import { projectsState } from "$lib/stores/projects/projects.svelte";
import { t } from "$lib/utils/i18n";
import type { ProcurementAsset } from "../../shared/types/procurement.type";
import { saveAssets, saveLocalExtras } from "./procurement-detail.stores";

/** Local (offline-first) asset mutations for one procurement. */

export interface AssetInput {
    assetName: string;
    specification?: string | null;
    quantity?: number | null;
    unit?: string | null;
}

async function persist(projectId: string | null, assets: ProcurementAsset[]): Promise<void> {
    if (!projectId) return;
    await saveLocalExtras(projectId);
    await saveAssets(projectId, assets);
}

export async function upsertAssetLocal(
    projectId: string | null,
    assets: ProcurementAsset[],
    data: AssetInput,
    editingId: string | null,
): Promise<ProcurementAsset[]> {
    let next = assets;
    if (editingId) {
        const a = next.find((x) => x.id === editingId);
        if (a) {
            a.assetName = data.assetName;
            a.specification = data.specification || "";
            a.quantity = data.quantity ?? undefined;
            a.unit = data.unit || "";
        }
        next = [...next];
    } else {
        next = [...next, {
            id: `A-${Date.now()}`,
            procurementId: projectId || "",
            assetName: data.assetName,
            specification: data.specification || "",
            quantity: data.quantity ?? undefined,
            unit: data.unit || "",
        }];
    }

    if (projectId) {
        projectsState.addActivity(
            projectId,
            editingId ? t('procurement.assetChangedTitle') : t('procurement.assetAdded'),
            editingId
                ? t('procurement.assetChangedNamed', { name: data.assetName })
                : t('procurement.assetAddedNamed', { name: data.assetName }),
            "User",
            "info"
        );
    }
    await persist(projectId, next);
    return next;
}

export async function deleteAssetLocal(
    projectId: string | null,
    assets: ProcurementAsset[],
    assetId: string,
): Promise<ProcurementAsset[]> {
    const next = assets.filter((a) => a.id !== assetId);
    const removed = assets.find((a) => a.id === assetId);
    if (projectId) {
        projectsState.addActivity(
            projectId,
            t('procurement.assetDeleted'),
            t('procurement.assetDeletedNamed', { name: removed?.assetName || assetId }),
            "User",
            "warning"
        );
    }
    await persist(projectId, next);
    return next;
}
