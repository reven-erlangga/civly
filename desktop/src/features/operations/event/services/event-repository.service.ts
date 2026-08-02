import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import { formatGraphqlUrl, getDeviceHeaders, syncMutation, registerSyncMutation, enqueueAndSync } from "@shared/utils/sync.util";
import { EVENTS_QUERY } from "../graphql/events.graphql";
import { EVENTS_BY_IDS_QUERY } from "../graphql/events-by-ids.graphql";
import { CREATE_EVENT_MUTATION } from "../graphql/create-event.graphql";
import type { Event, CreateEventInput } from "../types/event.type";

// Register mutations for offline queue processing
registerSyncMutation("event", "create", CREATE_EVENT_MUTATION);

export async function fetchEvents(serverUrl: string, month?: number, year?: number): Promise<Event[]> {
    if (!serverUrl) return [];
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const variables: { month?: number; year?: number } = {};
        if (month !== undefined) variables.month = month;
        if (year !== undefined) variables.year = year;

        const result = await client.query<{ events: Event[] }>({
            query: EVENTS_QUERY,
            variables,
            fetchPolicy: "network-only",
            context: { headers }
        });

        return result.data?.events ?? [];
    } catch (error) {
        throw error instanceof Error ? error : new Error(String(error));
    }
}

export async function fetchEventsByIds(serverUrl: string, ids: string[]): Promise<Event[]> {
    if (!serverUrl || !ids.length) return [];
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const result = await client.query<{ eventsByIds: Event[] }>({
            query: EVENTS_BY_IDS_QUERY,
            variables: { ids },
            fetchPolicy: "network-only",
            context: { headers }
        });

        return result.data?.eventsByIds ?? [];
    } catch (error) {
        throw error instanceof Error ? error : new Error(String(error));
    }
}

export async function createEvent(serverUrl: string, input: CreateEventInput): Promise<Event> {
    if (!serverUrl) throw new Error("URL Server wajib diisi.");

    // Offline-first: queue to local SQLite first, then attempt sync
    const result = await syncMutation<{ createEvent: Event }>(
        CREATE_EVENT_MUTATION,
        { input },
        "event",
        "create",
        serverUrl
    );

    if (result.data?.createEvent) {
        return result.data.createEvent;
    }

    // Fallback: direct Apollo call (fallback if syncMutation returned queued-only)
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const apolloResult = await client.mutate<{ createEvent: Event }, { input: CreateEventInput }>({
            mutation: CREATE_EVENT_MUTATION,
            variables: { input },
            context: { headers }
        });

        const data = apolloResult.data?.createEvent;
        if (!data) {
            throw new Error("Gagal membuat event.");
        }

        return data;
    } catch (error) {
        throw error instanceof Error ? error : new Error(String(error));
    }
}
import type { EventDateParts, EventDraft, EventItem } from "../types/event.type";

const MONTH_NAMES = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December"
];

function clampDay(day: number) {
    return Math.max(1, Math.min(28, day));
}

export function getEventMonthNames() {
    return MONTH_NAMES;
}

export function getEventMonthShortNames() {
    return MONTH_NAMES.map((month) => month.slice(0, 3));
}

export function buildDummyEvents(referenceDate = new Date()): EventItem[] {
    const month = referenceDate.getMonth();
    const year = referenceDate.getFullYear();
    const today = referenceDate.getDate();

    return [
        {
            id: `event-seed-maintenance-${year}-${month}`,
            title: "Server Maintenance Window",
            type: "Urgent",
            day: clampDay(today + 1),
            month,
            year,
            location: "Core Datacenter",
            startTime: "22:00",
            endTime: "23:30",
            description: "Planned dummy maintenance event for UI placeholder and modal testing.",
            assignee: "Infrastructure Team"
        },
        {
            id: `event-seed-rollout-${year}-${month}`,
            title: "Fleet Rollout Review",
            type: "Standard",
            day: clampDay(today + 4),
            month,
            year,
            location: "Operations Room",
            startTime: "10:00",
            endTime: "11:00",
            description: "Dummy review schedule for event feature while GraphQL integration is pending.",
            assignee: "Ops Lead"
        },
        {
            id: `event-seed-milestone-${year}-${month}`,
            title: "Monitoring Milestone",
            type: "Milestone",
            day: clampDay(today + 8),
            month,
            year,
            location: "Main HQ",
            startTime: "14:00",
            endTime: "15:30",
            description: "Placeholder milestone to keep calendar populated during the refactor phase.",
            assignee: "Product Owner"
        }
    ];
}

export function createEventDraft(dateParts: EventDateParts, event?: EventItem | null): EventDraft {
    return {
        id: event?.id,
        title: event?.title ?? "",
        type: event?.type ?? "Standard",
        location: event?.location ?? "",
        startTime: event?.startTime ?? "09:00",
        endTime: event?.endTime ?? "10:00",
        description: event?.description ?? "",
        assignee: event?.assignee ?? "Felix"
    };
}

export function getEventDateLabel(dateParts: EventDateParts) {
    return `${dateParts.day} ${MONTH_NAMES[dateParts.month]} ${dateParts.year}`;
}
