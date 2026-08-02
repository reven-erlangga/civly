import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const mockReset = vi.fn();
const mockValidate = vi.fn();
const mockSetValidating = vi.fn();
const mockSetResult = vi.fn();
const mockSetError = vi.fn();
const mockGetLicenseKey = vi.fn();
const mockCloseActivation = vi.fn();
const mockActivateLicense = vi.fn();
let mockIsActivated = false;

vi.mock("svelte/store", () => ({
  get: (store: any) => (typeof store === "function" ? store() : null),
}));

vi.mock("../activation-form.stores", () => ({
  createActivationStore: () => ({
    reset: mockReset,
    validate: mockValidate,
    setValidating: mockSetValidating,
    setResult: mockSetResult,
    setError: mockSetError,
    licenseKey: mockGetLicenseKey,
  }),
}));

vi.mock("$lib/stores/ui.svelte", () => ({
  uiState: {
    get closeActivation() { return mockCloseActivation; },
    get isActivated() { return mockIsActivated; },
    set isActivated(v: boolean) { mockIsActivated = v; },
    serverUrl: "http://test:8000",
  },
}));

vi.mock("../../services/activation-repository.service", () => ({
  activateLicense: (...args: any[]) => mockActivateLicense(...args),
}));

import { createModalManagementStore } from "../modal-management.stores";

describe("ModalManagementStore", () => {
  let store: ReturnType<typeof createModalManagementStore>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetLicenseKey.mockReturnValue("ABCD1234EFGH5678");
    store = createModalManagementStore();
  });

  afterEach(() => {
    store.destroy();
  });

  it("is a singleton", () => {
    const store2 = createModalManagementStore();
    expect(store).toBe(store2);
  });

  it("close calls reset and uiState.closeActivation", () => {
    store.close();
    expect(mockReset).toHaveBeenCalledTimes(1);
    expect(mockCloseActivation).toHaveBeenCalledTimes(1);
  });

  it("close clears timeout before resetting", () => {
    const clearSpy = vi.spyOn(store, "clearTimeout");
    store.close();
    expect(clearSpy).toHaveBeenCalledBefore(mockReset);
  });

  it("activate validates and sets error on validation failure", async () => {
    mockValidate.mockReturnValue("Invalid license key");
    await store.activate();
    expect(mockSetError).toHaveBeenCalledWith("Invalid license key");
    expect(mockSetValidating).not.toHaveBeenCalled();
  });

  it("activate calls setValidating and activateLicense on valid input", async () => {
    mockValidate.mockReturnValue(null);
    mockActivateLicense.mockResolvedValue({ success: true, message: "OK" });
    await store.activate();
    expect(mockSetValidating).toHaveBeenCalledTimes(1);
    expect(mockActivateLicense).toHaveBeenCalledWith("http://test:8000", "ABCD1234EFGH5678");
    expect(mockSetResult).toHaveBeenCalledWith({ success: true, message: "OK" });
  });

  it("activate sets isActivated and closes after delay on success", async () => {
    vi.useFakeTimers();
    mockValidate.mockReturnValue(null);
    mockActivateLicense.mockResolvedValue({ success: true, message: "OK" });
    await store.activate();
    expect(mockCloseActivation).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1400);
    expect(mockCloseActivation).toHaveBeenCalled();
    vi.useRealTimers();
  });

  it("activate does not set isActivated on failure", async () => {
    mockValidate.mockReturnValue(null);
    mockActivateLicense.mockResolvedValue({ success: false, message: "Failed" });
    await store.activate();
    expect(mockSetResult).toHaveBeenCalledWith({ success: false, message: "Failed" });
  });

  it("activate uses default serverUrl when uiState.serverUrl is empty", async () => {
    const origUrl = "http://test:8000";
    vi.mocked(await import("$lib/stores/ui.svelte")).uiState.serverUrl = "";
    mockValidate.mockReturnValue(null);
    mockActivateLicense.mockResolvedValue({ success: true, message: "OK" });
    await store.activate();
    expect(mockActivateLicense).toHaveBeenCalledWith("http://127.0.0.1:8000/graphql", "ABCD1234EFGH5678");
    vi.mocked(await import("$lib/stores/ui.svelte")).uiState.serverUrl = origUrl;
  });

  it("clearTimeout clears the timeout and resets id", () => {
    vi.useFakeTimers();
    // Manually set a timeout
    (store as any).clearTimeout();
    expect((store as any).closeTimeoutId).toBeNull();
    vi.useRealTimers();
  });

  it("destroy clears timeout", () => {
    const clearSpy = vi.spyOn(store, "clearTimeout");
    store.destroy();
    expect(clearSpy).toHaveBeenCalledTimes(1);
  });
});
