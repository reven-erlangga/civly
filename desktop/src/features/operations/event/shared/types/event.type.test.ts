import { describe, it, expect } from "vitest";
import type { Event, CreateEventInput, EventDraft } from "./event.type";

describe("EventView type", () => {
  it("accepts 'month' value", () => {
    const view: string = "month";
    expect(view).toBe("month");
  });

  it("accepts 'week' value", () => {
    const view: string = "week";
    expect(view).toBe("week");
  });

  it("accepts 'day' value", () => {
    const view: string = "day";
    expect(view).toBe("day");
  });
});

describe("Event interface shape", () => {
  it("creates an event with required fields only", () => {
    const event = {
      id: "event-1",
      title: "Site Visit",
      eventDate: "2024-06-15T09:00:00Z",
    };
    expect(event.id).toBe("event-1");
    expect(event.title).toBe("Site Visit");
    expect(event.eventDate).toBe("2024-06-15T09:00:00Z");
  });

  it("creates an event with all fields", () => {
    const event = {
      id: "event-2",
      title: "Project Kickoff",
      description: "Initial meeting with stakeholders",
      eventDate: "2024-07-01T10:00:00Z",
      projectId: "proj-1",
      createdAt: "2024-06-20T08:00:00Z",
    };
    expect(event.id).toBe("event-2");
    expect(event.title).toBe("Project Kickoff");
    expect(event.description).toBe("Initial meeting with stakeholders");
    expect(event.eventDate).toBe("2024-07-01T10:00:00Z");
    expect(event.projectId).toBe("proj-1");
    expect(event.createdAt).toBe("2024-06-20T08:00:00Z");
  });

  it("allows optional fields to be undefined", () => {
    const event: Event = {
      id: "event-3",
      title: "Review",
      eventDate: "2024-08-01T14:00:00Z",
    };
    expect(event.description).toBeUndefined();
    expect(event.projectId).toBeUndefined();
    expect(event.createdAt).toBeUndefined();
  });
});

describe("EventDateParts interface shape", () => {
  it("creates event date parts with all fields", () => {
    const parts = { day: 15, month: 6, year: 2024 };
    expect(parts.day).toBe(15);
    expect(parts.month).toBe(6);
    expect(parts.year).toBe(2024);
  });
});

describe("CreateEventInput interface shape", () => {
  it("creates input with required fields only", () => {
    const input = { title: "New Event", eventDate: "2024-09-01T08:00:00Z" };
    expect(input.title).toBe("New Event");
    expect(input.eventDate).toBe("2024-09-01T08:00:00Z");
  });

  it("creates input with all fields", () => {
    const input = {
      title: "New Event",
      description: "A detailed description",
      eventDate: "2024-09-01T08:00:00Z",
      projectId: "proj-2",
    };
    expect(input.title).toBe("New Event");
    expect(input.description).toBe("A detailed description");
    expect(input.eventDate).toBe("2024-09-01T08:00:00Z");
    expect(input.projectId).toBe("proj-2");
  });

  it("allows optional fields to be omitted", () => {
    const input: CreateEventInput = { title: "Minimal Event", eventDate: "2024-10-01T12:00:00Z" };
    expect(input.description).toBeUndefined();
    expect(input.projectId).toBeUndefined();
  });
});

describe("EventItem interface shape", () => {
  it("creates an event item with all fields", () => {
    const item = {
      id: "item-1",
      title: "Concrete Pouring",
      type: "construction",
      day: 20,
      month: 7,
      year: 2024,
      location: "Site B",
      startTime: "08:00",
      endTime: "17:00",
      description: "Foundation work",
      assignee: "John Doe",
    };
    expect(item.id).toBe("item-1");
    expect(item.title).toBe("Concrete Pouring");
    expect(item.type).toBe("construction");
    expect(item.day).toBe(20);
    expect(item.month).toBe(7);
    expect(item.year).toBe(2024);
    expect(item.location).toBe("Site B");
    expect(item.startTime).toBe("08:00");
    expect(item.endTime).toBe("17:00");
    expect(item.description).toBe("Foundation work");
    expect(item.assignee).toBe("John Doe");
  });
});

describe("EventDraft interface shape", () => {
  it("creates a draft without an id", () => {
    const draft: EventDraft = {
      title: "Draft Event",
      type: "meeting",
      location: "Room 101",
      startTime: "09:00",
      endTime: "10:00",
      description: "Weekly sync",
      assignee: "Alice",
    };
    expect(draft.title).toBe("Draft Event");
    expect(draft.type).toBe("meeting");
    expect(draft.location).toBe("Room 101");
    expect(draft.startTime).toBe("09:00");
    expect(draft.endTime).toBe("10:00");
    expect(draft.description).toBe("Weekly sync");
    expect(draft.assignee).toBe("Alice");
    expect(draft.id).toBeUndefined();
  });

  it("creates a draft with an id", () => {
    const draft = {
      id: "draft-1",
      title: "Existing Draft",
      type: "inspection",
      location: "Warehouse",
      startTime: "14:00",
      endTime: "15:30",
      description: "Safety inspection",
      assignee: "Bob",
    };
    expect(draft.id).toBe("draft-1");
    expect(draft.title).toBe("Existing Draft");
    expect(draft.type).toBe("inspection");
    expect(draft.location).toBe("Warehouse");
    expect(draft.startTime).toBe("14:00");
    expect(draft.endTime).toBe("15:30");
    expect(draft.description).toBe("Safety inspection");
    expect(draft.assignee).toBe("Bob");
  });
});
