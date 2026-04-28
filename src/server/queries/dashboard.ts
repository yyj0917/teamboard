import { endOfDay, endOfWeek, startOfDay, startOfWeek } from "date-fns";
import { and, asc, count, eq, gte, inArray, lte, or } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { type Event, events, type Task, tasks } from "@/db/schema";

export type DashboardStats = {
  todayEvents: number;
  openTasks: number;
  urgentTasks: number;
  completedThisWeek: number;
};

export type UpcomingEvent = Pick<
  Event,
  "id" | "title" | "description" | "location" | "startAt" | "endAt" | "allDay"
>;

export type TodayTask = Pick<Task, "id" | "title" | "status" | "dueAt" | "position">;

function firstCount(row: { value: number } | undefined): number {
  return row?.value ?? 0;
}

export const getDashboardStats = cache(async (workspaceId: string): Promise<DashboardStats> => {
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });

  const [todayEventsRows, openTasksRows, urgentTasksRows, completedThisWeekRows] =
    await Promise.all([
      db
        .select({ value: count() })
        .from(events)
        .where(
          and(
            eq(events.workspaceId, workspaceId),
            gte(events.startAt, todayStart),
            lte(events.startAt, todayEnd),
          ),
        ),
      db
        .select({ value: count() })
        .from(tasks)
        .where(
          and(eq(tasks.workspaceId, workspaceId), inArray(tasks.status, ["todo", "in_progress"])),
        ),
      db
        .select({ value: count() })
        .from(tasks)
        .where(
          and(
            eq(tasks.workspaceId, workspaceId),
            inArray(tasks.status, ["todo", "in_progress"]),
            or(eq(tasks.priority, "urgent"), lte(tasks.dueAt, todayEnd)),
          ),
        ),
      db
        .select({ value: count() })
        .from(tasks)
        .where(
          and(
            eq(tasks.workspaceId, workspaceId),
            eq(tasks.status, "done"),
            gte(tasks.completedAt, weekStart),
            lte(tasks.completedAt, weekEnd),
          ),
        ),
    ]);

  return {
    todayEvents: firstCount(todayEventsRows[0]),
    openTasks: firstCount(openTasksRows[0]),
    urgentTasks: firstCount(urgentTasksRows[0]),
    completedThisWeek: firstCount(completedThisWeekRows[0]),
  };
});

export const getUpcomingEvents = cache(
  async (workspaceId: string, limit = 3): Promise<UpcomingEvent[]> => {
    const now = new Date();
    const tomorrowEnd = endOfDay(new Date(now.getTime() + 24 * 60 * 60 * 1000));

    return await db
      .select({
        id: events.id,
        title: events.title,
        description: events.description,
        location: events.location,
        startAt: events.startAt,
        endAt: events.endAt,
        allDay: events.allDay,
      })
      .from(events)
      .where(
        and(
          eq(events.workspaceId, workspaceId),
          gte(events.startAt, now),
          lte(events.startAt, tomorrowEnd),
        ),
      )
      .orderBy(asc(events.startAt))
      .limit(limit);
  },
);

export const getTodayTasks = cache(async (workspaceId: string, limit = 8): Promise<TodayTask[]> => {
  return await db
    .select({
      id: tasks.id,
      title: tasks.title,
      status: tasks.status,
      dueAt: tasks.dueAt,
      position: tasks.position,
    })
    .from(tasks)
    .where(
      and(
        eq(tasks.workspaceId, workspaceId),
        inArray(tasks.status, ["todo", "in_progress", "done"]),
      ),
    )
    .orderBy(asc(tasks.position), asc(tasks.dueAt))
    .limit(limit);
});
