export type EventView = "month" | "week" | "day";

export interface Event {
  id: string;
  title: string;
  description?: string;
  eventDate: string; // DateTime ISO string
  projectId?: string;
  createdAt?: string;
  /** Whether this event has been synced to the backend */
  isStore?: boolean;
}

export interface CreateEventInput {
  /** Client-provided id so local rows and backend rows share one id. */
  id?: string;
  title: string;
  description?: string;
  eventDate: string; // DateTime ISO string
  projectId?: string;
}

export interface UpdateEventInput {
  title?: string;
  description?: string;
  eventDate?: string;
  projectId?: string;
}

export interface EventDateParts {
  day: number;
  month: number;
  year: number;
}

export interface EventItem {
  id: string;
  title: string;
  type: string;
  day: number;
  month: number;
  year: number;
  location: string;
  startTime: string;
  endTime: string;
  description: string;
  assignee: string;
}

export interface EventDraft {
  id?: string;
  title: string;
  type: string;
  location: string;
  startTime: string;
  endTime: string;
  description: string;
  assignee: string;
}
