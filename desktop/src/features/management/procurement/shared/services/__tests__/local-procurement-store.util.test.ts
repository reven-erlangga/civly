import { beforeEach, describe, expect, it } from "vitest";
import {
  _resetProcurementStore,
  createProcurementLocal,
  deleteProcurementLocal,
  getProcurementLocal,
  listProcurementsLocal,
  pageProcurementsLocal,
  PROCUREMENT_STORE_KEY,
  updateProcurementLocal,
  upsertProcurementSnapshotLocal,
} from "../local-procurement-store.util";
import { ProcurementStatus } from "../../types/procurement.type";

describe("local procurement store (browser fallback)", () => {
  beforeEach(() => {
    _resetProcurementStore();
    localStorage.removeItem("civly_local_companies");
  });

  it("starts empty", () => {
    expect(listProcurementsLocal()).toEqual([]);
    expect(getProcurementLocal("nope")).toBeNull();
  });

  it("creates a draft row with id, code and timestamps", () => {
    const created = createProcurementLocal({
      name: "Jembatan",
      budget: 1000,
      officerName: "Budi",
      officerTitle: "Manager",
    });

    expect(created.id).toBeTruthy();
    expect(created.code).toMatch(/^PROJ-/);
    expect(created.status).toBe(ProcurementStatus.Draft);
    expect(created.priority).toBe("Medium");
    expect(created.officer?.name).toBe("Budi");
    expect(created.createdAt).toBeTruthy();

    expect(listProcurementsLocal()).toHaveLength(1);
    expect(getProcurementLocal(created.id)?.name).toBe("Jembatan");
    expect(localStorage.getItem(PROCUREMENT_STORE_KEY)).toContain("Jembatan");
  });

  it("resolves the owning company from the local company store", () => {
    localStorage.setItem(
      "civly_local_companies",
      JSON.stringify([
        { company: { id: "c1", name: "PT Pemilik", code: "P1", status: "active" }, locations: [], contacts: [] },
      ]),
    );

    const created = createProcurementLocal({ name: "Tol", budget: 10, clientId: "c1" });

    expect(created.clientId).toBe("c1");
    expect(created.client).toEqual({ id: "c1", name: "PT Pemilik" });
    expect(created.company?.name).toBe("PT Pemilik");
  });

  it("updates fields and keeps the company when clientId is not part of the patch", () => {
    const created = createProcurementLocal({ name: "Awal", budget: 10 });

    updateProcurementLocal(created.id, { name: "Revisi", status: ProcurementStatus.Active });

    const updated = getProcurementLocal(created.id)!;
    expect(updated.name).toBe("Revisi");
    expect(updated.status).toBe(ProcurementStatus.Active);
    expect(updated.budget).toBe(10);
  });

  it("ignores updates for unknown ids", () => {
    updateProcurementLocal("missing", { name: "X" });
    expect(listProcurementsLocal()).toEqual([]);
  });

  it("deletes a row", () => {
    const created = createProcurementLocal({ name: "Hapus", budget: 10 });
    deleteProcurementLocal(created.id);
    expect(getProcurementLocal(created.id)).toBeNull();
  });

  it("upserts a backend snapshot by id", () => {
    const created = createProcurementLocal({ name: "Lokal", budget: 10 });
    upsertProcurementSnapshotLocal({ ...created, name: "Dari Server" });
    upsertProcurementSnapshotLocal({
      ...created,
      id: "server-2",
      name: "Baru",
    });

    expect(listProcurementsLocal()).toHaveLength(2);
    expect(getProcurementLocal(created.id)?.name).toBe("Dari Server");
  });

  it("pages, searches and counts statuses like the SQLite command", () => {
    const a = createProcurementLocal({ name: "Jembatan Cisadane", budget: 10 });
    updateProcurementLocal(a.id, { status: ProcurementStatus.Active });
    const b = createProcurementLocal({ name: "Gedung Sekolah", budget: 10 });
    updateProcurementLocal(b.id, { status: ProcurementStatus.Completed });
    createProcurementLocal({ name: "Jalan Desa", budget: 10 });

    const all = pageProcurementsLocal({ limit: 10, offset: 0 });
    expect(all.total).toBe(3);
    expect(all.activeCount).toBe(1);
    expect(all.completedCount).toBe(1);

    const searched = pageProcurementsLocal({ limit: 10, offset: 0, search: "jembatan" });
    expect(searched.total).toBe(1);
    expect(searched.items[0].name).toBe("Jembatan Cisadane");

    const completed = pageProcurementsLocal({
      limit: 10,
      offset: 0,
      status: ProcurementStatus.Completed,
    });
    expect(completed.total).toBe(1);

    const secondPage = pageProcurementsLocal({ limit: 2, offset: 2 });
    expect(secondPage.items).toHaveLength(1);
  });

  it("survives corrupt storage", () => {
    localStorage.setItem(PROCUREMENT_STORE_KEY, "{not json");
    expect(listProcurementsLocal()).toEqual([]);
  });
});
