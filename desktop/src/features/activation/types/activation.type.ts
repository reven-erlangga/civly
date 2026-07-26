export type LicenseStatus = "active" | "inactive" | "expired" | "suspended" | "revoked";

export type License = {
    id: string;
    code: string;
    status: string;
    deviceFingerprint: string;
    firstSeenAt: string;
};

export type ActivationResult = {
    success: boolean;
    message: string;
    errorCode?: string | null;
    license?: License | null;
    accessToken?: string | null;
    refreshToken?: string | null;
    expiresIn?: number | null;
};

export type HeartbeatResult = {
    success: boolean;
    status: string;
    errorCode?: string | null;
    message?: string;
    accessToken?: string | null;
    refreshToken?: string | null;
    expiresIn?: number | null;
};

