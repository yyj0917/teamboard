import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { type Workspace, type WorkspaceMember, workspaceMembers, workspaces } from "@/db/schema";

export const ACTIVE_WORKSPACE_COOKIE = "active-workspace-id";

export type ActiveWorkspaceContext = {
  workspace: Workspace;
  member: WorkspaceMember;
};

export async function getActiveWorkspace(userId: string): Promise<ActiveWorkspaceContext | null> {
  const cookieStore = await cookies();
  const requestedWorkspaceId = cookieStore.get(ACTIVE_WORKSPACE_COOKIE)?.value;

  if (requestedWorkspaceId) {
    const [active] = await db
      .select({ workspace: workspaces, member: workspaceMembers })
      .from(workspaceMembers)
      .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
      .where(
        and(
          eq(workspaceMembers.userId, userId),
          eq(workspaceMembers.workspaceId, requestedWorkspaceId),
        ),
      )
      .limit(1);

    if (active) {
      return active;
    }
  }

  const [personal] = await db
    .select({ workspace: workspaces, member: workspaceMembers })
    .from(workspaceMembers)
    .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
    .where(and(eq(workspaceMembers.userId, userId), eq(workspaces.isPersonal, true)))
    .limit(1);

  if (personal) {
    return personal;
  }

  const [firstMembership] = await db
    .select({ workspace: workspaces, member: workspaceMembers })
    .from(workspaceMembers)
    .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
    .where(eq(workspaceMembers.userId, userId))
    .limit(1);

  return firstMembership ?? null;
}

export async function setActiveWorkspaceCookie(workspaceId: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_WORKSPACE_COOKIE, workspaceId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}
