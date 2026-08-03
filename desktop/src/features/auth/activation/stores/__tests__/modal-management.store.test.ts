import { describe, it, expect, vi, beforeAll, afterAll, beforeEach, afterEach } from "vitest";
import { get } from "svelte/store";

// --- Mock window: point to globalThis so vi.useFakeTimers() intercepts setTimeout/clearTimeout ---
const originalWindow = (globalThis as any).window;
beforeAll(() => {
  (globalThis as any).window = globalThis as any;
});
afterAll(() => {
  (globalThis as any).window = originalWindow;
});

// --- Mocks ---
const mockFormStore = {
  reset: vi.fn(),
  validate: vi.fn(),
  setValidating: vi.fn(),
  setResult: vi.fn(),
  setError: vi.fn(),
  licenseKey: vi.fn(),
};

const mockCloseActivation = vi.fn();
let mockIsActivated = false;

const mockActivateLicense = vi.fn();

vi.mock("svelte/store", () => ({
  get: (store: any) => (typeof store === "function" ? store() : null),
}));

vi.mock("../activation-form.stores", () => ({
  createActivationStore: () => mockFormStore,
}));

vi.mock("$lib/stores/ui.svelte", () => ({
  uiState: {
    get closeActivation() {
      return mockCloseActivation;
    },
    get isActivated() {
      return mockIsActivated;
    },
    set isActivated(v: boolean) {
      mockIsActivated = v;
    },
    serverUrl: "http://test:8000",
  },
}));

vi.mock("../../services/activation-repository.service", () => ({
  activateLicense: (...args: any[]) => mockActivateLicense(...args),
}));

import { createModalManagementStore, _resetTestInstance } from "../modal-management.stores";

describe("ModalManagementStore", () => {
  let store: ReturnType<typeof createModalManagementStore>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockIsActivated = false;
    mockFormStore.licenseKey.mockReturnValue("ABCD1234EFGH5678");
    _resetTestInstance();
    store = createModalManagementStore();
  });

  afterEach(() => {
    store.destroy();
  });

  // --- Singleton ---

  it("returns the same instance on repeated calls (singleton)", () => {
    const store2 = createModalManagementStore();
    expect(store).toBe(store2);
  });

  // --- activate() with validation error ---

  it("activate with validation error calls form.setError and does NOT call activateLicense", async () => {
    mockFormStore.validate.mockReturnValue("Invalid license key");

    await store.activate();

    expect(mockFormStore.validate).toHaveBeenCalledOnce();
    expect(mockFormStore.setError).toHaveBeenCalledWith("Invalid license key");
    expect(mockFormStore.setValidating).not.toHaveBeenCalled();
    expect(mockActivateLicense).not.toHaveBeenCalled();
  });

  // --- activate() with valid key + successful activation ---

  it("activate with valid key calls setValidating, activateLicense, setResult", async () => {
    mockFormStore.validate.mockReturnValue(null);
    mockActivateLicense.mockResolvedValue({ success: true, message: "Activated" });

    await store.activate();

    expect(mockFormStore.setValidating).toHaveBeenCalledOnce();
    expect(mockActivateLicense).toHaveBeenCalledWith("http://test:8000", "ABCD1234EFGH5678");
    expect(mockFormStore.setResult).toHaveBeenCalledWith({ success: true, message: "Activated" });
  });

  it("activate sets uiState.isActivated = true on success", async () => {
    vi.useFakeTimers();
    mockFormStore.validate.mockReturnValue(null);
    mockActivateLicense.mockResolvedValue({ success: true, message: "Activated" });

    expect(mockIsActivated).toBe(false);

    await store.activate();

    expect(mockIsActivated).toBe(true);
    vi.useRealTimers();
  });

  it("activate sets a timeout and calls close() after 1400ms on success", async () => {
    vi.useFakeTimers();
    mockFormStore.validate.mockReturnValue(null);
    mockActivateLicense.mockResolvedValue({ success: true, message: "Activated" });

    // window.setTimeout now points to globalThis.setTimeout which vi.useFakeTimers replaced
    const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");

    await store.activate();

    expect(setTimeoutSpy).toHaveBeenCalledOnce();
    expect(setTimeoutSpy).toHaveBeenCalledWith(expect.any(Function), 1400);

    // closeActivation should NOT have been called before the timeout fires
    expect(mockCloseActivation).not.toHaveBeenCalled();

    // Advance past the 1400ms delay — the callback calls store.close()
    vi.advanceTimersByTime(1400);

    expect(mockCloseActivation).toHaveBeenCalledOnce();

    setTimeoutSpy.mockRestore();
    vi.useRealTimers();
  });

  // --- activate() with valid key + failed activation ---

  it("activate with failed activation calls setResult, does NOT set isActivated or timeout", async () => {
    vi.useFakeTimers();
    mockFormStore.validate.mockReturnValue(null);
    mockActivateLicense.mockResolvedValue({ success: false, message: "Invalid key" });

    const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");

    await store.activate();

    expect(mockFormStore.setResult).toHaveBeenCalledWith({ success: false, message: "Invalid key" });
    expect(mockIsActivated).toBe(false);
    expect(setTimeoutSpy).not.toHaveBeenCalled();

    setTimeoutSpy.mockRestore();
    vi.useRealTimers();
  });

  // --- close() ---

  it("close calls clearTimeout, resets form, and calls uiState.closeActivation", () => {
    const clearTimeoutSpy = vi.spyOn(store, "clearTimeout");

    store.close();

    expect(clearTimeoutSpy).toHaveBeenCalledOnce();
    expect(mockFormStore.reset).toHaveBeenCalledOnce();
    expect(mockCloseActivation).toHaveBeenCalledOnce();
  });

  it("close calls clearTimeout before reset and closeActivation", () => {
    const clearTimeoutSpy = vi.spyOn(store, "clearTimeout");

    store.close();

    expect(clearTimeoutSpy).toHaveBeenCalledBefore(mockFormStore.reset);
    expect(clearTimeoutSpy).toHaveBeenCalledBefore(mockCloseActivation);
  });

  // --- clearTimeout() ---

  it("clearTimeout prevents the close timeout from firing", async () => {
    vi.useFakeTimers();
    mockFormStore.validate.mockReturnValue(null);
    mockActivateLicense.mockResolvedValue({ success: true, message: "Activated" });

    await store.activate();

    // activate() set a 1400ms timeout — clear it before it fires
    store.clearTimeout();

    // Advance well past 1400ms
    vi.advanceTimersByTime(3000);

    // close() should NOT have been called because the timeout was cleared
    expect(mockCloseActivation).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it("clearTimeout is safe to call when no timeout is active (no crash)", () => {
    // Should not throw even though no timeout was set
    expect(() => store.clearTimeout()).not.toThrow();
  });

  it("activate clears any previous timeout before setting a new one", async () => {
    vi.useFakeTimers();
    mockFormStore.validate.mockReturnValue(null);
    mockActivateLicense.mockResolvedValue({ success: true, message: "Activated" });

    const clearTimeoutSpy = vi.spyOn(store, "clearTimeout");

    await store.activate();

    // clearTimeout is called inside activate() before setting a new timeout
    expect(clearTimeoutSpy).toHaveBeenCalled();

    clearTimeoutSpy.mockRestore();
    vi.useRealTimers();
  });

  // --- destroy() ---

  it("destroy calls clearTimeout", () => {
    const clearTimeoutSpy = vi.spyOn(store, "clearTimeout");

    store.destroy();

    expect(clearTimeoutSpy).toHaveBeenCalledOnce();
  });

  // --- Default serverUrl ---

  it("activate uses default serverUrl when uiState.serverUrl is empty", async () => {
    vi.useFakeTimers();
    const uiModule = await import("$lib/stores/ui.svelte");
    uiModule.uiState.serverUrl = "";

    mockFormStore.validate.mockReturnValue(null);
    mockActivateLicense.mockResolvedValue({ success: true, message: "Activated" });

    await store.activate();

    expect(mockActivateLicense).toHaveBeenCalledWith(
      "http://127.0.0.1:8080/graphql",
      "ABCD1234EFGH5678",
    );
    vi.useRealTimers();
  });
});
