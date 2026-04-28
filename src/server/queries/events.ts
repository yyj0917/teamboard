import { endOfDay, endOfMonth, startOfDay, startOfMonth } from "date-fns";
import { and, asc, eq, gte, lt, lte } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { type Event, events } from "@/db/schema";

export type CalendarEvent = Pick<
  Event,
  | "id"
  | "title"
  | "description"
  | "location"
  | "startAt"
  | "endAt"
  | "allDay"
  | "source"
  | "googleEventId"
  | "googleCalendarId"
>;

export const getMonthEvents = cache(
  async (workspaceId: string, year: number, month: number): Promise<CalendarEvent[]> => {
    const monthStart = startOfMonth(new Date(year, month - 1, 1));
    const nextMonthStart = new Date(year, month, 1);

    return await db
      .select({
        id: events.id,
        title: events.title,
        description: events.description,
        location: events.location,
        startAt: events.startAt,
        endAt: events.endAt,
        allDay: events.allDay,
        source: events.source,
        googleEventId: events.googleEventId,
        googleCalendarId: events.googleCalendarId,
      })
      .from(events)
      .where(
        and(
          eq(events.workspaceId, workspaceId),
          gte(events.startAt, monthStart),
          lt(events.startAt, nextMonthStart),
        ),
      )
      .orderBy(asc(events.startAt));
  },
);

export const getUpcomingEventsForDays = cache(
  async (workspaceId: string, days: number): Promise<CalendarEvent[]> => {
    const today = startOfDay(new Date());
    const end = endOfDay(new Date(today.getTime() + days * 24 * 60 * 60 * 1000));

    return await db
      .select({
        id: events.id,
        title: events.title,
        description: events.description,
        location: events.location,
        startAt: events.startAt,
        endAt: events.endAt,
        allDay: events.allDay,
        source: events.source,
        googleEventId: events.googleEventId,
        googleCalendarId: events.googleCalendarId,
      })
      .from(events)
      .where(
        and(
          eq(events.workspaceId, workspaceId),
          gte(events.startAt, today),
          lte(events.startAt, end),
        ),
      )
      .orderBy(asc(events.startAt));
  },
);

export const getEventsForCalendarWindow = cache(
  async (workspaceId: string, center: Date): Promise<CalendarEvent[]> => {
    const start = startOfMonth(center);
    const end = endOfMonth(center);

    return await db
      .select({
        id: events.id,
        title: events.title,
        description: events.description,
        location: events.location,
        startAt: events.startAt,
        endAt: events.endAt,
        allDay: events.allDay,
        source: events.source,
        googleEventId: events.googleEventId,
        googleCalendarId: events.googleCalendarId,
      })
      .from(events)
      .where(
        and(
          eq(events.workspaceId, workspaceId),
          gte(events.startAt, start),
          lte(events.startAt, end),
        ),
      )
      .orderBy(asc(events.startAt));
  },
);
