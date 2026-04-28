import { and, desc, eq, lt } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { activities, users } from "@/db/schema";

export type ActivityFeedItem = typeof activities.$inferSelect & {
  actor: Pick<typeof users.$inferSelect, "id" | "name" | "email" | "image">;
};

export const getActivityFeed = cache(
  async (
    workspaceId: string,
    options: { limit?: number; before?: Date } = {},
  ): Promise<ActivityFeedItem[]> => {
    const rows = await db
      .select({
        activity: activities,
        actor: {
          id: users.id,
          name: users.name,
          email: users.email,
          image: users.image,
        },
      })
      .from(activities)
      .innerJoin(users, eq(activities.actorId, users.id))
      .where(
        options.before
          ? and(eq(activities.workspaceId, workspaceId), lt(activities.createdAt, options.before))
          : eq(activities.workspaceId, workspaceId),
      )
      .orderBy(desc(activities.createdAt))
      .limit(options.limit ?? 20);

    return rows.map(({ activity, actor }) => ({ ...activity, actor }));
  },
);
