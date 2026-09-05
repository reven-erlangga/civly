export interface CalendarEvent {
    id?: string;
    title: string;
    day: number;
    month: number;
    year: number;
    description?: string;
    location?: string;
    startTime?: string;
}
