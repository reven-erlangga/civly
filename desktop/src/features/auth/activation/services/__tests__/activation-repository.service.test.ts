import { describe, it, expect, vi, beforeEach } from "vitest";

// ---- Hoisted mock refs (available before vi.mock factories execute) ----

const { mockSyncMutation, mockRegisterSyncMutation, mockFormatGraphqlUrl, mockSaveSession } = vi.hoisted(
  () => ({
    mockSyncMutation: vi.fn(),
    mockRegisterSyncMutation: vi.fn(),
    mockFormatGraphqlUrl: vi.fn((url: string) => `${url}/graphql`),
    mockSaveSession: vi.fn(),
  }),
);

// ---- Module-level mocks ----

vi.mock("../../../../shared/utils/sync.util", () => ({
  syncMutation: mockSyncMutation,
  registerSyncMutation: mockRegisterSyncMutation,
  formatGraphqlUrl: mockFormatGraphqlUrl,
  saveSession: mockSaveSession,
}));

vi.mock("../../graphql/activate-license.graphql", () => ({
  TOKEN_LICENSE_MUTATION: "TOKEN_LICENSE_MUTATION_MOCK",
  REFRESH_LICENSE_TOKEN_MUTATION: "REFRESH_LICENSE_TOKEN_MUTATION_MOCK",
}));

vi.mock("../../graphql/heartbeat-license.graphql", () => ({
  HEARTBEAT_LICENSE_MUTATION: "HEARTBEAT_LICENSE_MUTATION_MOCK",
}));

// ---- Module under test (import triggers module-level registerSyncMutation calls) ----

import { activateLicense, heartbeatLicense } from "../activation-repository.service";
import { TOKEN_LICENSE_MUTATION } from "../../graphql/activate-license.graphql";
import { HEARTBEAT_LICENSE_MUTATION } from "../../graphql/heartbeat-license.graphql";

// =============================================================================
// Module-level registration (runs once on import)
// =============================================================================

describe("module-level registration", () => {
  it("registers activate mutation on import", () => {
    expect(mockRegisterSyncMutation).toHaveBeenCalledWith("license", "activate", TOKEN_LICENSE_MUTATION);
  });

  it("registers heartbeat mutation on import", () => {
    expect(mockRegisterSyncMutation).toHaveBeenCalledWith("license", "heartbeat", HEARTBEAT_LICENSE_MUTATION);
  });

  it("calls registerSyncMutation exactly twice", () => {
    expect(mockRegisterSyncMutation).toHaveBeenCalledTimes(2);
  });
});

// =============================================================================
// activateLicense
// =============================================================================

describe("activateLicense", () => {
  const SERVER = "http://test:8000";
  const CODE = "TESTCODE123";

  beforeEach(() => {
    vi.clearAllMocks();
  });

  // -- Success flows (active status + tokens → saves session) --

  it("returns success with 'active' status and saves session", async () => {
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: {
        tokenLicense: {
          status: "active",
          accessToken: "access-1",
          refreshToken: "refresh-1",
          expiresIn: 3600,
          errorCode: null,
        },
      },
    });

    const result = await activateLicense(SERVER, CODE);

    expect(result.success).toBe(true);
    expect(result.message).toBe("Aktivasi lisensi berhasil.");
    expect(result.accessToken).toBe("access-1");
    expect(result.refreshToken).toBe("refresh-1");
    expect(result.expiresIn).toBe(3600);
    expect(mockSaveSession).toHaveBeenCalledWith("access-1", "refresh-1", 3600);
  });

  it("returns success with 'SUCCESS' status and saves session", async () => {
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: {
        tokenLicense: {
          status: "SUCCESS",
          accessToken: "access-2",
          refreshToken: "refresh-2",
          expiresIn: 7200,
          errorCode: null,
        },
      },
    });

    const result = await activateLicense(SERVER, CODE);

    expect(result.success).toBe(true);
    expect(mockSaveSession).toHaveBeenCalledWith("access-2", "refresh-2", 7200);
  });

  it("returns success with 'success' status and saves session", async () => {
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: {
        tokenLicense: {
          status: "success",
          accessToken: "access-3",
          refreshToken: "refresh-3",
          expiresIn: 1800,
          errorCode: null,
        },
      },
    });

    const result = await activateLicense(SERVER, CODE);

    expect(result.success).toBe(true);
    expect(mockSaveSession).toHaveBeenCalledWith("access-3", "refresh-3", 1800);
  });

  // -- Inactive / error-code branches --

  it("handles 'invalid_code' error code", async () => {
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: {
        tokenLicense: {
          status: "inactive",
          accessToken: null,
          refreshToken: null,
          expiresIn: null,
          errorCode: "invalid_code",
        },
      },
    });

    const result = await activateLicense(SERVER, CODE);

    expect(result.success).toBe(false);
    expect(result.message).toBe("Kode lisensi tidak valid atau tidak ditemukan.");
    expect(result.errorCode).toBe("invalid_code");
    expect(result.accessToken).toBeNull();
    expect(mockSaveSession).not.toHaveBeenCalled();
  });

  it("handles 'already_activated' error code", async () => {
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: {
        tokenLicense: {
          status: "inactive",
          errorCode: "already_activated",
        },
      },
    });

    const result = await activateLicense(SERVER, CODE);

    expect(result.success).toBe(false);
    expect(result.message).toBe("Lisensi sudah digunakan di perangkat lain.");
    expect(result.errorCode).toBe("already_activated");
    expect(mockSaveSession).not.toHaveBeenCalled();
  });

  it("handles 'revoked' error code", async () => {
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: {
        tokenLicense: {
          status: "inactive",
          errorCode: "revoked",
        },
      },
    });

    const result = await activateLicense(SERVER, CODE);

    expect(result.success).toBe(false);
    expect(result.message).toBe("Lisensi ini telah dicabut oleh administrator.");
    expect(result.errorCode).toBe("revoked");
    expect(mockSaveSession).not.toHaveBeenCalled();
  });

  it("handles 'expired' error code", async () => {
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: {
        tokenLicense: {
          status: "inactive",
          errorCode: "expired",
        },
      },
    });

    const result = await activateLicense(SERVER, CODE);

    expect(result.success).toBe(false);
    expect(result.message).toBe("Masa berlaku lisensi sudah habis.");
    expect(result.errorCode).toBe("expired");
    expect(mockSaveSession).not.toHaveBeenCalled();
  });

  it("handles unknown error code with fallback message containing the code", async () => {
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: {
        tokenLicense: {
          status: "inactive",
          errorCode: "suspended",
        },
      },
    });

    const result = await activateLicense(SERVER, CODE);

    expect(result.success).toBe(false);
    expect(result.message).toContain("suspended");
    expect(mockSaveSession).not.toHaveBeenCalled();
  });

  it("handles null errorCode with fallback message", async () => {
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: {
        tokenLicense: {
          status: "inactive",
          accessToken: null,
          refreshToken: null,
          expiresIn: null,
          errorCode: null,
        },
      },
    });

    const result = await activateLicense(SERVER, CODE);

    expect(result.success).toBe(false);
    expect(result.message).toBe("Gagal aktivasi: Status lisensi tidak aktif");
    expect(mockSaveSession).not.toHaveBeenCalled();
  });

  // -- No-data fallback --

  it("returns queued message when tokenLicense is null", async () => {
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: { tokenLicense: null },
    });

    const result = await activateLicense(SERVER, CODE);

    expect(result.success).toBe(true);
    expect(result.message).toBe("Data aktivasi tersimpan, akan disinkronkan saat online.");
    expect(mockSaveSession).not.toHaveBeenCalled();
  });

  it("returns queued message when response has no data", async () => {
    mockSyncMutation.mockResolvedValue({ success: true, data: null });

    const result = await activateLicense(SERVER, CODE);

    expect(result.success).toBe(true);
    expect(result.message).toBe("Data aktivasi tersimpan, akan disinkronkan saat online.");
    expect(mockSaveSession).not.toHaveBeenCalled();
  });

  // -- Failure flows --

  it("returns SYNC_FAILED with original error message on generic error", async () => {
    mockSyncMutation.mockResolvedValue({
      success: false,
      error: "Something went wrong",
    });

    const result = await activateLicense(SERVER, CODE);

    expect(result.success).toBe(false);
    expect(result.errorCode).toBe("SYNC_FAILED");
    expect(result.message).toBe("Something went wrong");
    // formatGraphqlUrl should NOT be called for non-network errors
    expect(mockFormatGraphqlUrl).not.toHaveBeenCalled();
  });

  it("returns network-specific error and calls formatGraphqlUrl for 'Failed to fetch'", async () => {
    mockSyncMutation.mockResolvedValue({
      success: false,
      error: "Failed to fetch",
    });

    const result = await activateLicense(SERVER, CODE);

    expect(result.success).toBe(false);
    expect(result.errorCode).toBe("SYNC_FAILED");
    expect(result.message).toContain("Tidak dapat terhubung ke server backend");
    expect(result.message).toContain(`${SERVER}/graphql`);
    expect(mockFormatGraphqlUrl).toHaveBeenCalledWith(SERVER);
  });

  it("handles 'NetworkError' case-insensitively and calls formatGraphqlUrl", async () => {
    mockSyncMutation.mockResolvedValue({
      success: false,
      error: "NetworkError: connection refused",
    });

    const result = await activateLicense(SERVER, CODE);

    expect(result.message).toContain("Tidak dapat terhubung ke server backend");
    expect(mockFormatGraphqlUrl).toHaveBeenCalledWith(SERVER);
  });

  it("returns fallback message when syncMutation error is undefined", async () => {
    mockSyncMutation.mockResolvedValue({
      success: false,
      error: undefined,
    });

    const result = await activateLicense(SERVER, CODE);

    expect(result.success).toBe(false);
    expect(result.errorCode).toBe("SYNC_FAILED");
    expect(result.message).toContain("Gagal menyimpan data aktivasi");
    expect(mockFormatGraphqlUrl).not.toHaveBeenCalled();
  });
});

// =============================================================================
// heartbeatLicense
// =============================================================================

describe("heartbeatLicense", () => {
  const SERVER = "http://test:8000";
  const CODE = "TESTCODE123";

  beforeEach(() => {
    vi.clearAllMocks();
  });

  // -- Success flows --

  it("returns success with active status", async () => {
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: { heartbeatLicense: { status: "active", errorCode: null } },
    });

    const result = await heartbeatLicense(SERVER, CODE);

    expect(result.success).toBe(true);
    expect(result.status).toBe("active");
    expect(result.errorCode).toBeNull();
  });

  it("returns success with SUCCESS status", async () => {
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: { heartbeatLicense: { status: "SUCCESS", errorCode: null } },
    });

    const result = await heartbeatLicense(SERVER, CODE);

    expect(result.success).toBe(true);
    expect(result.status).toBe("SUCCESS");
  });

  it("returns success with success status", async () => {
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: { heartbeatLicense: { status: "success", errorCode: null } },
    });

    const result = await heartbeatLicense(SERVER, CODE);

    expect(result.success).toBe(true);
    expect(result.status).toBe("success");
  });

  // -- Failure flows --

  it("returns error result when syncMutation fails", async () => {
    mockSyncMutation.mockResolvedValue({
      success: false,
      error: "Connection refused",
    });

    const result = await heartbeatLicense(SERVER, CODE);

    expect(result.success).toBe(false);
    expect(result.status).toBe("error");
    expect(result.errorCode).toBe("SYNC_FAILED");
    expect(result.message).toContain("Connection refused");
  });

  it("returns error result with default message when error is undefined", async () => {
    mockSyncMutation.mockResolvedValue({
      success: false,
      error: undefined,
    });

    const result = await heartbeatLicense(SERVER, CODE);

    expect(result.success).toBe(false);
    expect(result.status).toBe("error");
    expect(result.message).toContain("timeout");
  });

  it("returns inactive status with errorCode when status is not active", async () => {
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: { heartbeatLicense: { status: "inactive", errorCode: "expired" } },
    });

    const result = await heartbeatLicense(SERVER, CODE);

    expect(result.success).toBe(false);
    expect(result.status).toBe("inactive");
    expect(result.errorCode).toBe("expired");
  });

  // -- Timeout path (withTimeout helper) --

  it("handles timeout rejection through withTimeout", async () => {
    mockSyncMutation.mockImplementation(
      () => new Promise((_, reject) => setTimeout(() => reject(new Error("Request timed out")), 50)),
    );

    await expect(heartbeatLicense(SERVER, CODE)).rejects.toThrow("Request timed out");
  });

  // -- No-data fallback --

  it("returns queued status when heartbeatLicense data is null", async () => {
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: { heartbeatLicense: null },
    });

    const result = await heartbeatLicense(SERVER, CODE);

    expect(result.success).toBe(true);
    expect(result.status).toBe("queued");
  });

  it("returns queued status when response has no data", async () => {
    mockSyncMutation.mockResolvedValue({ success: true, data: null });

    const result = await heartbeatLicense(SERVER, CODE);

    expect(result.success).toBe(true);
    expect(result.status).toBe("queued");
  });

  // -- syncMutation call verification --

  it("calls syncMutation with correct arguments for heartbeat", async () => {
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: { heartbeatLicense: { status: "active", errorCode: null } },
    });

    await heartbeatLicense(SERVER, CODE);

    expect(mockSyncMutation).toHaveBeenCalledWith(
      HEARTBEAT_LICENSE_MUTATION,
      { code: CODE },
      "license",
      "heartbeat",
      SERVER,
    );
  });
});
