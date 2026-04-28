import type { calendar_v3 } from "googleapis";

type GoogleEventDate = {
  startAt: Date;
  endAt: Date;
  allDay: boolean;
};

function parseAllDayDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function toGoogleDateRange(event: {
  startAt: Date;
  endAt: Date;
  allDay: boolean;
}): Pick<calendar_v3.Schema$Event, "start" | "end"> {
  if (event.allDay) {
    return {
      start: { date: event.startAt.toISOString().slice(0, 10) },
      end: { date: event.endAt.toISOString().slice(0, 10) },
    };
  }

  return {
    start: { dateTime: event.startAt.toISOString() },
    end: { dateTime: event.endAt.toISOString() },
  };
}

export function fromGoogleEventDate(googleEvent: calendar_v3.Schema$Event): GoogleEventDate | null {
  const start = googleEvent.start;
  const end = googleEvent.end;

  if (!start || !end) {
    return null;
  }

  if (start.date && end.date) {
    return {
      startAt: parseAllDayDate(start.date),
      endAt: parseAllDayDate(end.date),
      allDay: true,
    };
  }

  if (start.dateTime && end.dateTime) {
    return {
      startAt: new Date(start.dateTime),
      endAt: new Date(end.dateTime),
      allDay: false,
    };
  }

  return null;
}

export function toGoogleEventBody(event: {
  title: string;
  description?: string | null;
  location?: string | null;
  startAt: Date;
  endAt: Date;
  allDay: boolean;
}): calendar_v3.Schema$Event {
  return {
    summary: event.title,
    description: event.description ?? undefined,
    location: event.location ?? undefined,
    ...toGoogleDateRange(event),
  };
}
