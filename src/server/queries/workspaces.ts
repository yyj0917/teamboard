import { and, asc, eq } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { users, type Workspace, workspaceMembers, workspaces } from "@/db/schema";

export const getPersonalWorkspace = cache(async (userId: string): Promise<Workspace | null> => {
  const [ownedPersonal] = await db
    .select()
    .from(workspaces)
    .where(and(eq(workspaces.ownerId, userId), eq(workspaces.isPersonal, true)))
    .limit(1);

  if (ownedPersonal) {
    return ownedPersonal;
  }

  const [membership] = await db
    .select({ workspace: workspaces })
    .from(workspaceMembers)
    .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
    .where(eq(workspaceMembers.userId, userId))
    .limit(1);

  return membership?.workspace ?? null;
});

export type MyWorkspace = Workspace & {
  role: typeof workspaceMembers.$inferSelect.role;
};

export const getMyWorkspaces = cache(async (userId: string): Promise<MyWorkspace[]> => {
  const rows = await db
    .select({ workspace: workspaces, role: workspaceMembers.role })
    .from(workspaceMembers)
    .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
    .where(eq(workspaceMembers.userId, userId))
    .orderBy(asc(workspaces.isPersonal), asc(workspaces.name));

  return rows.map(({ workspace, role }) => ({ ...workspace, role }));
});

export type WorkspaceMemberWithUser = typeof workspaceMembers.$inferSelect & {
  user: Pick<typeof users.$inferSelect, "id" | "name" | "email" | "image">;
};

export const getWorkspaceMembers = cache(
  async (workspaceId: string): Promise<WorkspaceMemberWithUser[]> => {
    const rows = await db
      .select({
        membership: workspaceMembers,
        user: {
          id: users.id,
          name: users.name,
          email: users.email,
          image: users.image,
        },
      })
      .from(workspaceMembers)
      .innerJoin(users, eq(workspaceMembers.userId, users.id))
      .where(eq(workspaceMembers.workspaceId, workspaceId))
      .orderBy(asc(workspaceMembers.role), asc(users.name));

    return rows.map(({ membership, user }) => ({ ...membership, user }));
  },
);
