import { and, asc, eq, gte, inArray, lte } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { events, tasks } from "@/db/schema";
import { requireAuth } from "@/lib/auth-helpers";
import type { ScheduledNotificationItem } from "@/lib/notification-scheduler";
import { getActiveWorkspace } from "@/lib/workspace-context";

export async function GET(): Promise<NextResponse> {
  const authResult = await requireAuth();
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: 401 });
  }

  const active = await getActiveWorkspace(authResult.user.id);
  if (!active) {
    return NextResponse.json({ error: "WORKSPACE_NOT_FOUND" }, { status: 404 });
  }

  const now = new Date();
  const eventWindowEnd = new Date(now.getTime() + 5 * 60 * 1000);
  const taskWindowEnd = new Date(now.getTime() + 30 * 60 * 1000);

  const [eventRows, taskRows] = await Promise.all([
    db
      .select({ id: events.id, title: events.title, startAt: events.startAt })
      .from(events)
      .where(
        and(
          eq(events.workspaceId, active.workspace.id),
          gte(events.startAt, now),
          lte(events.startAt, eventWindowEnd),
        ),
      )
      .orderBy(asc(events.startAt)),
    db
      .select({ id: tasks.id, title: tasks.title, dueAt: tasks.dueAt })
      .from(tasks)
      .where(
        and(
          eq(tasks.workspaceId, active.workspace.id),
          eq(tasks.assigneeId, authResult.user.id),
          inArray(tasks.status, ["todo", "in_progress"]),
          gte(tasks.dueAt, now),
          lte(tasks.dueAt, taskWindowEnd),
        ),
      )
      .orderBy(asc(tasks.dueAt)),
  ]);

  const data: ScheduledNotificationItem[] = [
    ...eventRows.map((event) => ({
      id: `event-${event.id}`,
      type: "event" as const,
      title: event.title,
      notifyAt: event.startAt.toISOString(),
    })),
    ...taskRows.flatMap((task) =>
      task.dueAt
        ? [
            {
              id: `task-${task.id}`,
              type: "task" as const,
              title: task.title,
              notifyAt: task.dueAt.toISOString(),
            },
          ]
        : [],
    ),
  ];

  return NextResponse.json({ data });
}
