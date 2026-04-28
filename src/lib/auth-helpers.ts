import { and, eq } from "drizzle-orm";
import type { Session } from "next-auth";
import { db } from "@/db";
import { workspaceMembers } from "@/db/schema";
import { auth } from "./auth";

type AuthenticatedUser = NonNullable<Session["user"]> & { id: string };

export async function requireAuth(): Promise<
  { ok: true; user: AuthenticatedUser } | { ok: false; error: "UNAUTHORIZED" }
> {
  const session = await auth();

  if (!session?.user?.id) {
    return { ok: false, error: "UNAUTHORIZED" };
  }

  return { ok: true, user: { ...session.user, id: session.user.id } };
}

export async function requireWorkspaceMember(
  userId: string,
  workspaceId: string,
): Promise<
  { ok: true; member: typeof workspaceMembers.$inferSelect } | { ok: false; error: "FORBIDDEN" }
> {
  const [member] = await db
    .select()
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.userId, userId), eq(workspaceMembers.workspaceId, workspaceId)))
    .limit(1);

  if (!member) {
    return { ok: false, error: "FORBIDDEN" };
  }

  return { ok: true, member };
}
