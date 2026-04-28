"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { activities, users, type Workspace, workspaceMembers, workspaces } from "@/db/schema";
import { requireAuth, requireWorkspaceMember } from "@/lib/auth-helpers";
import { getErrorMessage } from "@/lib/errors";
import { canInviteMembers, canRemoveMember, canUpdateMemberRole } from "@/lib/permissions";
import {
  createWorkspaceInput,
  inviteMemberInput,
  removeMemberInput,
  switchWorkspaceInput,
  updateRoleInput,
} from "@/lib/validations/workspace";
import { ACTIVE_WORKSPACE_COOKIE, setActiveWorkspaceCookie } from "@/lib/workspace-context";
import { getPersonalWorkspace } from "@/server/queries/workspaces";

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string; message?: string };

function revalidateWorkspaceSurfaces(): void {
  revalidatePath("/", "layout");
  revalidatePath("/dashboard");
  revalidatePath("/settings");
  revalidatePath("/settings/workspace");
}

export async function createWorkspace(rawInput: unknown): Promise<ActionResult<Workspace>> {
  const authResult = await requireAuth();
  if (!authResult.ok) {
    return { success: false, error: authResult.error };
  }

  const parsed = createWorkspaceInput.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: "INVALID_INPUT", message: parsed.error.message };
  }

  const [slugExists] = await db
    .select({ id: workspaces.id })
    .from(workspaces)
    .where(eq(workspaces.slug, parsed.data.slug))
    .limit(1);

  if (slugExists) {
    return { success: false, error: "SLUG_TAKEN", message: "이미 사용 중인 주소예요" };
  }

  const [workspace] = await db
    .insert(workspaces)
    .values({
      name: parsed.data.name,
      slug: parsed.data.slug,
      isPersonal: false,
      ownerId: authResult.user.id,
    })
    .returning();

  if (!workspace) {
    return { success: false, error: "CREATE_FAILED" };
  }

  await db.insert(workspaceMembers).values({
    workspaceId: workspace.id,
    userId: authResult.user.id,
    role: "owner",
  });
  await db.insert(activities).values({
    workspaceId: workspace.id,
    actorId: authResult.user.id,
    action: "created",
    targetType: "member",
    targetId: authResult.user.id,
    metadata: { title: workspace.name, workspaceId: workspace.id },
  });

  await setActiveWorkspaceCookie(workspace.id);
  revalidateWorkspaceSurfaces();
  return { success: true, data: workspace };
}

export async function switchWorkspace(rawInput: unknown): Promise<ActionResult<{ id: string }>> {
  const authResult = await requireAuth();
  if (!authResult.ok) {
    return { success: false, error: authResult.error };
  }

  const parsed = switchWorkspaceInput.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: "INVALID_INPUT", message: parsed.error.message };
  }

  const membership = await requireWorkspaceMember(authResult.user.id, parsed.data.workspaceId);
  if (!membership.ok) {
    return { success: false, error: membership.error };
  }

  await setActiveWorkspaceCookie(parsed.data.workspaceId);
  revalidateWorkspaceSurfaces();
  return { success: true, data: { id: parsed.data.workspaceId } };
}

export async function switchWorkspaceAndRedirect(workspaceId: string): Promise<never> {
  const result = await switchWorkspace({ workspaceId });
  if (!result.success) {
    throw new Error(getErrorMessage(result.error));
  }

  redirect("/dashboard");
}

export async function inviteMember(rawInput: unknown): Promise<ActionResult<{ userId: string }>> {
  const authResult = await requireAuth();
  if (!authResult.ok) {
    return { success: false, error: authResult.error };
  }

  const parsed = inviteMemberInput.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: "INVALID_INPUT", message: parsed.error.message };
  }

  const membership = await requireWorkspaceMember(authResult.user.id, parsed.data.workspaceId);
  if (!membership.ok) {
    return { success: false, error: membership.error };
  }
  if (!canInviteMembers(membership.member)) {
    return { success: false, error: "FORBIDDEN" };
  }

  const [targetUser] = await db
    .select()
    .from(users)
    .where(sql`lower(${users.email}) = ${parsed.data.email.toLowerCase()}`)
    .limit(1);

  if (!targetUser) {
    return { success: false, error: "NOT_FOUND", message: "아직 가입하지 않은 사용자예요" };
  }

  const [existing] = await db
    .select()
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, parsed.data.workspaceId),
        eq(workspaceMembers.userId, targetUser.id),
      ),
    )
    .limit(1);

  if (existing) {
    return { success: false, error: "ALREADY_MEMBER", message: "이미 멤버예요" };
  }

  await db.insert(workspaceMembers).values({
    workspaceId: parsed.data.workspaceId,
    userId: targetUser.id,
    role: parsed.data.role,
  });
  await db.insert(activities).values({
    workspaceId: parsed.data.workspaceId,
    actorId: authResult.user.id,
    action: "invited",
    targetType: "member",
    targetId: targetUser.id,
    metadata: { email: targetUser.email, role: parsed.data.role },
  });

  revalidateWorkspaceSurfaces();
  return { success: true, data: { userId: targetUser.id } };
}

export async function updateMemberRole(
  rawInput: unknown,
): Promise<ActionResult<{ userId: string }>> {
  const authResult = await requireAuth();
  if (!authResult.ok) {
    return { success: false, error: authResult.error };
  }

  const parsed = updateRoleInput.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: "INVALID_INPUT", message: parsed.error.message };
  }

  const actorMembership = await requireWorkspaceMember(authResult.user.id, parsed.data.workspaceId);
  if (!actorMembership.ok) {
    return { success: false, error: actorMembership.error };
  }
  if (!canUpdateMemberRole(actorMembership.member) || parsed.data.userId === authResult.user.id) {
    return { success: false, error: "FORBIDDEN" };
  }

  const [target] = await db
    .select()
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, parsed.data.workspaceId),
        eq(workspaceMembers.userId, parsed.data.userId),
      ),
    )
    .limit(1);

  if (!target || target.role === "owner") {
    return { success: false, error: "FORBIDDEN" };
  }

  await db
    .update(workspaceMembers)
    .set({ role: parsed.data.role })
    .where(
      and(
        eq(workspaceMembers.workspaceId, parsed.data.workspaceId),
        eq(workspaceMembers.userId, parsed.data.userId),
      ),
    );
  await db.insert(activities).values({
    workspaceId: parsed.data.workspaceId,
    actorId: authResult.user.id,
    action: "updated",
    targetType: "member",
    targetId: parsed.data.userId,
    metadata: { role: parsed.data.role },
  });

  revalidateWorkspaceSurfaces();
  return { success: true, data: { userId: parsed.data.userId } };
}

export async function removeMember(rawInput: unknown): Promise<ActionResult<{ userId: string }>> {
  const authResult = await requireAuth();
  if (!authResult.ok) {
    return { success: false, error: authResult.error };
  }

  const parsed = removeMemberInput.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: "INVALID_INPUT", message: parsed.error.message };
  }

  const actorMembership = await requireWorkspaceMember(authResult.user.id, parsed.data.workspaceId);
  if (!actorMembership.ok) {
    return { success: false, error: actorMembership.error };
  }
  const targetMembership = await requireWorkspaceMember(
    parsed.data.userId,
    parsed.data.workspaceId,
  );
  if (!targetMembership.ok || !canRemoveMember(actorMembership.member, targetMembership.member)) {
    return { success: false, error: "FORBIDDEN" };
  }

  await db
    .delete(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, parsed.data.workspaceId),
        eq(workspaceMembers.userId, parsed.data.userId),
      ),
    );
  await db.insert(activities).values({
    workspaceId: parsed.data.workspaceId,
    actorId: authResult.user.id,
    action: "deleted",
    targetType: "member",
    targetId: parsed.data.userId,
    metadata: { userId: parsed.data.userId },
  });

  revalidateWorkspaceSurfaces();
  return { success: true, data: { userId: parsed.data.userId } };
}

export async function leaveWorkspace(
  rawInput: unknown,
): Promise<ActionResult<{ workspaceId: string }>> {
  const authResult = await requireAuth();
  if (!authResult.ok) {
    return { success: false, error: authResult.error };
  }

  const parsed = switchWorkspaceInput.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: "INVALID_INPUT", message: parsed.error.message };
  }

  const membership = await requireWorkspaceMember(authResult.user.id, parsed.data.workspaceId);
  if (!membership.ok) {
    return { success: false, error: membership.error };
  }
  if (membership.member.role === "owner") {
    return { success: false, error: "OWNER_CANNOT_LEAVE" };
  }

  await db
    .delete(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, parsed.data.workspaceId),
        eq(workspaceMembers.userId, authResult.user.id),
      ),
    );

  const cookieStore = await cookies();
  if (cookieStore.get(ACTIVE_WORKSPACE_COOKIE)?.value === parsed.data.workspaceId) {
    const personal = await getPersonalWorkspace(authResult.user.id);
    if (personal) {
      await setActiveWorkspaceCookie(personal.id);
    }
  }

  revalidateWorkspaceSurfaces();
  return { success: true, data: { workspaceId: parsed.data.workspaceId } };
}
