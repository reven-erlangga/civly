import { describe, it, expect } from "vitest";
import type { LicenseStatus, License, ActivationResult, HeartbeatResult } from "../activation.type";

describe("LicenseStatus type", () => {
  it("accepts 'active' as a valid status", () => {
    const status: LicenseStatus = "active";
    expect(status).toBe("active");
  });

  it("accepts 'inactive' as a valid status", () => {
    const status: LicenseStatus = "inactive";
    expect(status).toBe("inactive");
  });

  it("accepts 'expired' as a valid status", () => {
    const status: LicenseStatus = "expired";
    expect(status).toBe("expired");
  });

  it("accepts 'suspended' as a valid status", () => {
    const status: LicenseStatus = "suspended";
    expect(status).toBe("suspended");
  });

  it("accepts 'revoked' as a valid status", () => {
    const status: LicenseStatus = "revoked";
    expect(status).toBe("revoked");
  });
});

describe("License interface", () => {
  it("shapes a valid License object", () => {
    const license: License = {
      id: "lic-123",
      code: "ABCD-1234",
      status: "active",
      deviceFingerprint: "fp-abc",
      firstSeenAt: "2026-01-01T00:00:00Z",
    };
    expect(license.id).toBe("lic-123");
    expect(license.code).toBe("ABCD-1234");
    expect(license.status).toBe("active");
    expect(license.deviceFingerprint).toBe("fp-abc");
    expect(license.firstSeenAt).toBe("2026-01-01T00:00:00Z");
  });
});

describe("ActivationResult interface", () => {
  it("shapes a success result", () => {
    const result: ActivationResult = {
      success: true,
      message: "Activated!",
      errorCode: null,
      license: null,
      accessToken: "acc-token",
      refreshToken: "ref-token",
      expiresIn: 3600,
    };
    expect(result.success).toBe(true);
    expect(result.accessToken).toBe("acc-token");
    expect(result.expiresIn).toBe(3600);
  });

  it("shapes a failure result without extra fields", () => {
    const result: ActivationResult = {
      success: false,
      message: "Failed",
      errorCode: "invalid_code",
    };
    expect(result.success).toBe(false);
    expect(result.errorCode).toBe("invalid_code");
  });
});

describe("HeartbeatResult interface", () => {
  it("shapes a success heartbeat", () => {
    const result: HeartbeatResult = {
      success: true,
      status: "active",
      errorCode: null,
    };
    expect(result.success).toBe(true);
    expect(result.status).toBe("active");
  });

  it("shapes a failure heartbeat", () => {
    const result: HeartbeatResult = {
      success: false,
      status: "error",
      errorCode: "SYNC_FAILED",
      message: "Connection timeout",
    };
    expect(result.success).toBe(false);
    expect(result.message).toBe("Connection timeout");
  });
});
