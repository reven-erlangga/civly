import { getLocaleTag } from "$lib/utils/i18n";
import type { EventDateParts } from "../types/event.type";

/** Pure date/format helpers for the event calendar (no state). */

/** Split an event's ISO date into day/month/year parts (0-based month). */
export function getEventDateParts(event: { eventDate: string }): EventDateParts {
    const d = new Date(event.eventDate);
    return { day: d.getDate(), month: d.getMonth(), year: d.getFullYear() };
}

/** Short time for list rows, e.g. "10:00 AM". */
export function formatEventTime(isoString: string): string {
    const d = new Date(isoString);
    return d.toLocaleTimeString(getLocaleTag(), { hour: "2-digit", minute: "2-digit" });
}

/** Long date-time for the detail view. */
export function formatEventDateTime(isoString: string): string {
    const d = new Date(isoString);
    return d.toLocaleDateString(getLocaleTag(), {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

/** Normalize month overflow (e.g. month -1 → December of previous year). */
export function normalizeMonthYear(month: number, year: number) {
    const date = new Date(year, month, 1);
    return {
        month: date.getMonth(),
        year: date.getFullYear(),
    };
}

/** Current month/year for initial calendar state. */
export function createInitialDate() {
    const now = new Date();
    return {
        month: now.getMonth(),
        year: now.getFullYear(),
    };
}

/** Days in a month (month is 0-based). */
export function getDaysInMonth(month: number, year: number): number {
    return new Date(year, month + 1, 0).getDate();
}

/** Weekday of the 1st (0 = Sunday). */
export function getFirstDayOfMonth(month: number, year: number): number {
    return new Date(year, month, 1).getDay();
}

/** Calendar-day equality (ignores time). */
export function isSameDay(d1: Date, d2: Date): boolean {
    return (
        d1.getFullYear() === d2.getFullYear() &&
        d1.getMonth() === d2.getMonth() &&
        d1.getDate() === d2.getDate()
    );
}
