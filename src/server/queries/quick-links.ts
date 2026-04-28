import { and, asc, eq, or } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { type QuickLink, quickLinks } from "@/db/schema";

export const getQuickLinks = cache(
  async (workspaceId: string, userId: string): Promise<QuickLink[]> => {
    return await db
      .select()
      .from(quickLinks)
      .where(
        and(
          eq(quickLinks.workspaceId, workspaceId),
          or(eq(quickLinks.creatorId, userId), eq(quickLinks.isShared, true)),
        ),
      )
      .orderBy(asc(quickLinks.position), asc(quickLinks.createdAt));
  },
);
