import { z } from "zod";

export const KEY_LENGTH = 16;

export const licenseKeySchema = z
    .string()
    .length(KEY_LENGTH, "Masukkan 16 karakter license key terlebih dahulu.")
    .regex(/^[A-Z0-9]+$/, "License key hanya boleh berisi huruf kapital dan angka.");

export function createEmptyKeys(): string[] {
    return Array.from({ length: KEY_LENGTH }, () => "");
}

export function sanitizeChar(value: string): string {
    return value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(-1);
}

export function sanitizeText(value: string, maxLength = KEY_LENGTH): string {
    return value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, maxLength);
}

export function validateLicenseKey(code: string): string | null {
    const result = licenseKeySchema.safeParse(code);
    if (!result.success) {
        return result.error.errors[0]?.message ?? "License key tidak valid.";
    }
    return null;
}
