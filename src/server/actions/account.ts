"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  accounts,
  activities,
  events,
  googleSyncTokens,
  quickLinks,
  sessions,
  tasks,
  users,
  workspaceMembers,
  workspaces,
} from "@/db/schema";
import { requireAuth } from "@/lib/auth-helpers";

type ActionResult<T> = { success: true; data: T } | { success: false; error: string };

type AccountExport = {
  exportedAt: string;
  user: {
    id: string;
    name: string | null;
    email: string;
    image: string | null;
    createdAt: Date;
  };
  memberships: Array<typeof workspaceMembers.$inferSelect>;
  ownedWorkspaces: Array<typeof workspaces.$inferSelect>;
  tasks: Array<typeof tasks.$inferSelect>;
  events: Array<typeof events.$inferSelect>;
  quickLinks: Array<typeof quickLinks.$inferSelect>;
  activities: Array<typeof activities.$inferSelect>;
};

const deleteAccountInput = z.object({
  email: z.string().email(),
});

export async function exportMyData(): Promise<ActionResult<AccountExport>> {
  const authResult = await requireAuth();
  if (!authResult.ok) {
    return { success: false, error: authResult.error };
  }

  const [user] = await db.select().from(users).where(eq(users.id, authResult.user.id)).limit(1);
  if (!user) {
    return { success: false, error: "NOT_FOUND" };
  }

  const [memberships, ownedWorkspaces, createdTasks, createdEvents, createdLinks, myActivities] =
    await Promise.all([
      db.select().from(workspaceMembers).where(eq(workspaceMembers.userId, user.id)),
      db.select().from(workspaces).where(eq(workspaces.ownerId, user.id)),
      db.select().from(tasks).where(eq(tasks.creatorId, user.id)),
      db.select().from(events).where(eq(events.creatorId, user.id)),
      db.select().from(quickLinks).where(eq(quickLinks.creatorId, user.id)),
      db.select().from(activities).where(eq(activities.actorId, user.id)),
    ]);

  return {
    success: true,
    data: {
      exportedAt: new Date().toISOString(),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image,
        createdAt: user.createdAt,
      },
      memberships,
      ownedWorkspaces,
      tasks: createdTasks,
      events: createdEvents,
      quickLinks: createdLinks,
      activities: myActivities,
    },
  };
}

export async function deleteMyAccount(rawInput: unknown): Promise<ActionResult<{ deleted: true }>> {
  const authResult = await requireAuth();
  if (!authResult.ok) {
    return { success: false, error: authResult.error };
  }

  const parsed = deleteAccountInput.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: "INVALID_INPUT" };
  }

  const [user] = await db.select().from(users).where(eq(users.id, authResult.user.id)).limit(1);
  if (!user) {
    return { success: false, error: "NOT_FOUND" };
  }

  if (parsed.data.email.toLowerCase() !== user.email.toLowerCase()) {
    return { success: false, error: "EMAIL_MISMATCH" };
  }

  await db.delete(quickLinks).where(eq(quickLinks.creatorId, user.id));
  await db.delete(events).where(eq(events.creatorId, user.id));
  await db.delete(tasks).where(eq(tasks.creatorId, user.id));
  await db.delete(activities).where(eq(activities.actorId, user.id));
  await db.delete(googleSyncTokens).where(eq(googleSyncTokens.userId, user.id));
  await db.delete(workspaceMembers).where(eq(workspaceMembers.userId, user.id));
  await db
    .delete(workspaces)
    .where(and(eq(workspaces.ownerId, user.id), eq(workspaces.isPersonal, true)));
  await db.delete(workspaces).where(eq(workspaces.ownerId, user.id));
  await db.delete(sessions).where(eq(sessions.userId, user.id));
  await db.delete(accounts).where(eq(accounts.userId, user.id));
  await db.delete(users).where(eq(users.id, user.id));

  return { success: true, data: { deleted: true } };
}
