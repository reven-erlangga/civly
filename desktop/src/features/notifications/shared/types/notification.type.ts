/**
 * Core notification data model for the Civly notifications module.
 */

/** The kind of notification. Rules in the management module are keyed by this. */
export type NotificationType = "task-reminder" | "system" | "general";

/** Where a notification is delivered. */
export type NotificationChannel = "in-app" | "desktop" | "both";

/** A single notification shown in the in-app notification center. */
export interface NotificationItem {
    id: string;
    type: NotificationType;
    title: string;
    body: string;
    createdAt: number;
    read: boolean;
    entityId?: string;
    entityType?: string;
}

/**
 * A management rule that decides whether a notification type becomes a
 * desktop (macOS / Windows) notification and how far ahead reminders fire.
 */
export interface NotificationRule {
    type: NotificationType;
    /** Localized label shown in the management UI. */
    label: string;
    /** Short description shown in the management UI. */
    description: string;
    /** Master toggle: allow this type to be created at all. */
    enabled: boolean;
    /** When true, this type is also delivered as a desktop (Mac/Windows) notification. */
    desktopEnabled: boolean;
    /** Lead time in minutes for reminder types (e.g. 10 = "10 minutes before"). */
    leadMinutes: number;
}
