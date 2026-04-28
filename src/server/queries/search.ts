import { and, asc, eq, ilike, or } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { events, quickLinks, tasks } from "@/db/schema";

export type SearchResult =
  | {
      id: string;
      type: "task";
      title: string;
      subtitle: string;
      href: "/dashboard";
    }
  | {
      id: string;
      type: "event";
      title: string;
      subtitle: string;
      href: "/calendar";
    }
  | {
      id: string;
      type: "quick_link";
      title: string;
      subtitle: string;
      href: string;
    };

export const searchAll = cache(
  async (workspaceId: string, userId: string, query: string): Promise<SearchResult[]> => {
    const normalized = query.trim();
    if (normalized.length < 1) {
      return [];
    }

    const pattern = `%${normalized}%`;
    const [taskRows, eventRows, linkRows] = await Promise.all([
      db
        .select({
          id: tasks.id,
          title: tasks.title,
          status: tasks.status,
        })
        .from(tasks)
        .where(and(eq(tasks.workspaceId, workspaceId), ilike(tasks.title, pattern)))
        .orderBy(asc(tasks.position))
        .limit(8),
      db
        .select({
          id: events.id,
          title: events.title,
          startAt: events.startAt,
        })
        .from(events)
        .where(and(eq(events.workspaceId, workspaceId), ilike(events.title, pattern)))
        .orderBy(asc(events.startAt))
        .limit(8),
      db
        .select({
          id: quickLinks.id,
          title: quickLinks.title,
          url: quickLinks.url,
        })
        .from(quickLinks)
        .where(
          and(
            eq(quickLinks.workspaceId, workspaceId),
            or(eq(quickLinks.creatorId, userId), eq(quickLinks.isShared, true)),
            ilike(quickLinks.title, pattern),
          ),
        )
        .orderBy(asc(quickLinks.position))
        .limit(8),
    ]);

    return [
      ...taskRows.map<SearchResult>((task) => ({
        id: task.id,
        type: "task",
        title: task.title,
        subtitle: task.status === "done" ? "완료된 할 일" : "할 일",
        href: "/dashboard",
      })),
      ...eventRows.map<SearchResult>((event) => ({
        id: event.id,
        type: "event",
        title: event.title,
        subtitle: new Intl.DateTimeFormat("ko-KR", {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }).format(event.startAt),
        href: "/calendar",
      })),
      ...linkRows.map<SearchResult>((link) => ({
        id: link.id,
        type: "quick_link",
        title: link.title,
        subtitle: new URL(link.url).hostname.replace(/^www\./, ""),
        href: link.url,
      })),
    ];
  },
);
