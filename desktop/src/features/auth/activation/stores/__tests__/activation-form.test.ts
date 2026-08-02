import { describe, it, expect, beforeEach } from "vitest";
import { get } from "svelte/store";
import { createActivationStore, _resetTestInstance } from "../activation-form.stores";
import { FormStatus } from "@shared/type/response.type";

describe("activationFormStore", () => {
  let store: ReturnType<typeof createActivationStore>;

  beforeEach(() => {
    _resetTestInstance();
    store = createActivationStore();
  });

  it("should initialize with empty keys", () => {
    const keys = get(store.keys);
    expect(keys).toHaveLength(16);
    keys.forEach((k) => expect(k).toBe(""));
  });

  it("should initialize with idle status", () => {
    const status = get(store.status);
    expect(status).toBe(FormStatus.idle);
  });

  it("should not be ready when keys are empty", () => {
    expect(get(store.isReady)).toBe(false);
  });

  it("should be ready when all 16 characters are filled", () => {
    store.handlePaste("ABCD1234EFGH5678");
    expect(get(store.isReady)).toBe(true);
  });

  it("should not be ready with partial keys", () => {
    store.handlePaste("ABCD");
    expect(get(store.isReady)).toBe(false);
  });

  it("should handle setKeyAt correctly", () => {
    store.setKeyAt(0, "A");
    store.setKeyAt(5, "F");
    const keys = get(store.keys);
    expect(keys[0]).toBe("A");
    expect(keys[5]).toBe("F");
  });

  it("should sanitize input in setKeyAt", () => {
    store.setKeyAt(0, "a");
    const keys = get(store.keys);
    expect(keys[0]).toBe("A");
  });

  it("should remove non-alphanumeric in setKeyAt", () => {
    store.setKeyAt(0, "-");
    const keys = get(store.keys);
    expect(keys[0]).toBe("");
  });

  it("should handle backspace", () => {
    store.setKeyAt(3, "X");
    expect(get(store.keys)[3]).toBe("X");
    store.handleBackspace(3);
    expect(get(store.keys)[3]).toBe("");
  });

  it("should handle paste with full key", () => {
    store.handlePaste("ABCD1234EFGH5678");
    const keys = get(store.keys);
    expect(keys.join("")).toBe("ABCD1234EFGH5678");
  });

  it("should sanitize pasted text", () => {
    store.handlePaste("abcd-1234-efgh-5678");
    const keys = get(store.keys);
    expect(keys.join("")).toBe("ABCD1234EFGH5678");
  });

  it("should truncate long pasted text", () => {
    store.handlePaste("A".repeat(32));
    const keys = get(store.keys);
    expect(keys.join("").length).toBe(16);
  });

  it("should build licenseKey derived store", () => {
    store.handlePaste("ABCD1234EFGH5678");
    expect(get(store.licenseKey)).toBe("ABCD1234EFGH5678");
  });

  it("should validate correctly", () => {
    store.handlePaste("ABCD1234EFGH5678");
    expect(store.validate()).toBeNull();

    store.clear();
    expect(store.validate()).not.toBeNull();
  });

  it("should setValidating updates status", () => {
    store.setValidating();
    expect(get(store.status)).toBe(FormStatus.loading);
    expect(get(store.isValidating)).toBe(true);
  });

  it("should setResult with success", () => {
    store.setResult({ success: true, message: "Success!" });
    const status = get(store.status);
    expect(status).toBe(FormStatus.success);
    expect(get(store.message)).toBe("Success!");
  });

  it("should setResult with failure", () => {
    store.setResult({ success: false, message: "Failed!" });
    const status = get(store.status);
    expect(status).toBe(FormStatus.error);
    expect(get(store.message)).toBe("Failed!");
  });

  it("should setError", () => {
    store.setError("Some error");
    expect(get(store.status)).toBe(FormStatus.error);
    expect(get(store.message)).toBe("Some error");
  });

  it("should reset to initial state", () => {
    store.handlePaste("ABCD1234EFGH5678");
    store.setResult({ success: true, message: "Activated!" });
    store.reset();

    const keys = get(store.keys);
    keys.forEach((k) => expect(k).toBe(""));
    expect(get(store.status)).toBe(FormStatus.idle);
    expect(get(store.message)).toBe("");
  });

  it("should clear keys only", () => {
    store.handlePaste("ABCD1234EFGH5678");
    store.clear();

    const keys = get(store.keys);
    keys.forEach((k) => expect(k).toBe(""));
  });
});
