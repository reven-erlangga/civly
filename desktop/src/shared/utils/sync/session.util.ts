import { saveLocalOnly, getLocalPreference } from "./storage.util";

let cachedAccessToken: string | null = null;
let cachedRefreshToken: string | null = null;
let tokenExpiryTimestamp: number = 0;

export async function saveSession(accessToken: string, refreshToken: string, expiresIn: number) {
    cachedAccessToken = accessToken;
    cachedRefreshToken = refreshToken;
    tokenExpiryTimestamp = Date.now() + expiresIn * 1000;
    await saveLocalOnly("accessToken", accessToken);
    await saveLocalOnly("refreshToken", refreshToken);
    await saveLocalOnly("tokenExpiry", String(tokenExpiryTimestamp));
}

export async function clearSession() {
    cachedAccessToken = null;
    cachedRefreshToken = null;
    tokenExpiryTimestamp = 0;
    await saveLocalOnly("accessToken", "");
    await saveLocalOnly("refreshToken", "");
    await saveLocalOnly("tokenExpiry", "0");
}

export async function getAccessToken(): Promise<string | null> {
    if (cachedAccessToken) return cachedAccessToken;
    cachedAccessToken = await getLocalPreference("accessToken");
    return cachedAccessToken;
}

export async function getRefreshToken(): Promise<string | null> {
    if (cachedRefreshToken) return cachedRefreshToken;
    cachedRefreshToken = await getLocalPreference("refreshToken");
    return cachedRefreshToken;
}

export async function isSessionValid(): Promise<boolean> {
    if (tokenExpiryTimestamp === 0) {
        const storedExpiry = await getLocalPreference("tokenExpiry");
        tokenExpiryTimestamp = parseInt(storedExpiry || "0", 10);
    }
    return Date.now() < tokenExpiryTimestamp;
}
