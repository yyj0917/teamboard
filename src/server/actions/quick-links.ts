"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { activities, type QuickLink, quickLinks, type WorkspaceMember } from "@/db/schema";
import { requireAuth } from "@/lib/auth-helpers";
import { fetchOgMetadata } from "@/lib/og-fetch";
import { canDeleteSharedResource } from "@/lib/permissions";
import {
  createQuickLinkInput,
  deleteQuickLinkInput,
  updateQuickLinkInput,
} from "@/lib/validations/quick-links";
import { getActiveWorkspace } from "@/lib/workspace-context";

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string; message?: string };

async function getActionContext(): Promise<
  | { success: true; userId: string; workspaceId: string; member: WorkspaceMember }
  | { success: false; error: "UNAUTHORIZED" | "WORKSPACE_NOT_FOUND" }
> {
  const authResult = await requireAuth();
  if (!authResult.ok) {
    return { success: false, error: authResult.error };
  }

  const context = await getActiveWorkspace(authResult.user.id);
  if (!context) {
    return { success: false, error: "WORKSPACE_NOT_FOUND" };
  }

  return {
    success: true,
    userId: authResult.user.id,
    workspaceId: context.workspace.id,
    member: context.member,
  };
}

function revalidateQuickLinkSurfaces(): void {
  revalidatePath("/dashboard");
  revalidatePath("/settings");
}

export async function createQuickLink(rawInput: unknown): Promise<ActionResult<QuickLink>> {
  const context = await getActionContext();
  if (!context.success) {
    return { success: false, error: context.error };
  }

  const parsed = createQuickLinkInput.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: "INVALID_INPUT", message: parsed.error.message };
  }

  const metadata = await fetchOgMetadata(parsed.data.url);
  const [maxPosition] = await db
    .select({ value: sql<number>`COALESCE(MAX(${quickLinks.position}), -1)` })
    .from(quickLinks)
    .where(eq(quickLinks.workspaceId, context.workspaceId));

  const [link] = await db
    .insert(quickLinks)
    .values({
      workspaceId: context.workspaceId,
      creatorId: context.userId,
      title: parsed.data.title ?? metadata.title,
      url: parsed.data.url,
      description: parsed.data.description ?? metadata.description,
      faviconUrl: metadata.faviconUrl,
      isShared: parsed.data.isShared,
      position: (maxPosition?.value ?? -1) + 1,
    })
    .returning();

  if (!link) {
    return { success: false, error: "CREATE_FAILED" };
  }

  await db.insert(activities).values({
    workspaceId: context.workspaceId,
    actorId: context.userId,
    action: "created",
    targetType: "quick_link",
    targetId: link.id,
    metadata: { title: link.title, url: link.url },
  });

  revalidateQuickLinkSurfaces();
  return { success: true, data: link };
}

export async function updateQuickLink(rawInput: unknown): Promise<ActionResult<QuickLink>> {
  const context = await getActionContext();
  if (!context.success) {
    return { success: false, error: context.error };
  }

  const parsed = updateQuickLinkInput.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: "INVALID_INPUT", message: parsed.error.message };
  }

  const { id, ...patch } = parsed.data;
  const [link] = await db
    .update(quickLinks)
    .set(patch)
    .where(
      and(
        eq(quickLinks.id, id),
        eq(quickLinks.workspaceId, context.workspaceId),
        eq(quickLinks.creatorId, context.userId),
      ),
    )
    .returning();

  if (!link) {
    return { success: false, error: "NOT_FOUND" };
  }

  await db.insert(activities).values({
    workspaceId: context.workspaceId,
    actorId: context.userId,
    action: "updated",
    targetType: "quick_link",
    targetId: link.id,
    metadata: { title: link.title, url: link.url },
  });

  revalidateQuickLinkSurfaces();
  return { success: true, data: link };
}

export async function deleteQuickLink(rawInput: unknown): Promise<ActionResult<{ id: string }>> {
  const context = await getActionContext();
  if (!context.success) {
    return { success: false, error: context.error };
  }

  const parsed = deleteQuickLinkInput.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: "INVALID_INPUT", message: parsed.error.message };
  }

  const [existing] = await db
    .select()
    .from(quickLinks)
    .where(and(eq(quickLinks.id, parsed.data.id), eq(quickLinks.workspaceId, context.workspaceId)))
    .limit(1);

  if (!existing) {
    return { success: false, error: "NOT_FOUND" };
  }
  if (!canDeleteSharedResource(context.member, existing.creatorId)) {
    return { success: false, error: "FORBIDDEN" };
  }

  await db.delete(quickLinks).where(eq(quickLinks.id, existing.id));
  await db.insert(activities).values({
    workspaceId: context.workspaceId,
    actorId: context.userId,
    action: "deleted",
    targetType: "quick_link",
    targetId: existing.id,
    metadata: { title: existing.title, url: existing.url },
  });

  revalidateQuickLinkSurfaces();
  return { success: true, data: { id: existing.id } };
}
