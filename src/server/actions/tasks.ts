"use server";

import { and, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import type { WorkspaceMember } from "@/db/schema";
import { activities, type Task, tasks } from "@/db/schema";
import { requireAuth } from "@/lib/auth-helpers";
import { canDeleteTask, canEditTask } from "@/lib/permissions";
import {
  createTaskInput,
  deleteTaskInput,
  reorderTasksInput,
  toggleTaskInput,
  updateTaskInput,
} from "@/lib/validations/tasks";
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

function revalidateTaskSurfaces(): void {
  revalidatePath("/dashboard");
  revalidatePath("/tasks");
}

export async function createTask(rawInput: unknown): Promise<ActionResult<Task>> {
  const context = await getActionContext();
  if (!context.success) {
    return { success: false, error: context.error };
  }

  const parsed = createTaskInput.safeParse(rawInput);

  if (!parsed.success) {
    return { success: false, error: "INVALID_INPUT", message: parsed.error.message };
  }

  const [maxPosition] = await db
    .select({ value: sql<number>`COALESCE(MAX(${tasks.position}), -1)` })
    .from(tasks)
    .where(eq(tasks.workspaceId, context.workspaceId));

  const [task] = await db
    .insert(tasks)
    .values({
      ...parsed.data,
      workspaceId: context.workspaceId,
      creatorId: context.userId,
      assigneeId: parsed.data.assigneeId ?? context.userId,
      position: (maxPosition?.value ?? -1) + 1,
    })
    .returning();

  if (!task) {
    return { success: false, error: "CREATE_FAILED" };
  }

  await db.insert(activities).values({
    workspaceId: context.workspaceId,
    actorId: context.userId,
    action: "created",
    targetType: "task",
    targetId: task.id,
    metadata: { title: task.title },
  });

  revalidateTaskSurfaces();
  return { success: true, data: task };
}

export async function updateTask(rawInput: unknown): Promise<ActionResult<Task>> {
  const context = await getActionContext();
  if (!context.success) {
    return { success: false, error: context.error };
  }

  const parsed = updateTaskInput.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: "INVALID_INPUT", message: parsed.error.message };
  }

  const { id, ...patch } = parsed.data;
  const [existing] = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, id), eq(tasks.workspaceId, context.workspaceId)))
    .limit(1);

  if (!existing) {
    return { success: false, error: "NOT_FOUND" };
  }
  if (!canEditTask(context.member, existing)) {
    return { success: false, error: "FORBIDDEN" };
  }

  const [task] = await db.update(tasks).set(patch).where(eq(tasks.id, id)).returning();

  if (!task) {
    return { success: false, error: "UPDATE_FAILED" };
  }

  await db.insert(activities).values({
    workspaceId: context.workspaceId,
    actorId: context.userId,
    action: "updated",
    targetType: "task",
    targetId: task.id,
    metadata: { title: task.title },
  });

  revalidateTaskSurfaces();
  return { success: true, data: task };
}

export async function toggleTask(rawInput: unknown): Promise<ActionResult<Task>> {
  const context = await getActionContext();
  if (!context.success) {
    return { success: false, error: context.error };
  }

  const parsed = toggleTaskInput.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: "INVALID_INPUT", message: parsed.error.message };
  }

  const [existing] = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, parsed.data.id), eq(tasks.workspaceId, context.workspaceId)))
    .limit(1);

  if (!existing) {
    return { success: false, error: "NOT_FOUND" };
  }
  if (!canEditTask(context.member, existing)) {
    return { success: false, error: "FORBIDDEN" };
  }

  const nextStatus = existing.status === "done" ? "todo" : "done";
  const [task] = await db
    .update(tasks)
    .set({
      status: nextStatus,
      completedAt: nextStatus === "done" ? new Date() : null,
    })
    .where(eq(tasks.id, existing.id))
    .returning();

  if (!task) {
    return { success: false, error: "UPDATE_FAILED" };
  }

  await db.insert(activities).values({
    workspaceId: context.workspaceId,
    actorId: context.userId,
    action: nextStatus === "done" ? "completed" : "reopened",
    targetType: "task",
    targetId: task.id,
    metadata: { title: task.title },
  });

  revalidateTaskSurfaces();
  return { success: true, data: task };
}

export async function deleteTask(rawInput: unknown): Promise<ActionResult<{ id: string }>> {
  const context = await getActionContext();
  if (!context.success) {
    return { success: false, error: context.error };
  }

  const parsed = deleteTaskInput.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: "INVALID_INPUT", message: parsed.error.message };
  }

  const [existing] = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, parsed.data.id), eq(tasks.workspaceId, context.workspaceId)))
    .limit(1);

  if (!existing) {
    return { success: false, error: "NOT_FOUND" };
  }
  if (!canDeleteTask(context.member, existing)) {
    return { success: false, error: "FORBIDDEN" };
  }

  await db.delete(tasks).where(eq(tasks.id, parsed.data.id));
  await db.insert(activities).values({
    workspaceId: context.workspaceId,
    actorId: context.userId,
    action: "deleted",
    targetType: "task",
    targetId: existing.id,
    metadata: { title: existing.title },
  });

  revalidateTaskSurfaces();
  return { success: true, data: { id: existing.id } };
}

export async function reorderTasks(rawInput: unknown): Promise<ActionResult<{ count: number }>> {
  const context = await getActionContext();
  if (!context.success) {
    return { success: false, error: context.error };
  }

  const parsed = reorderTasksInput.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: "INVALID_INPUT", message: parsed.error.message };
  }

  const existing = await db
    .select({ id: tasks.id })
    .from(tasks)
    .where(
      and(eq(tasks.workspaceId, context.workspaceId), inArray(tasks.id, parsed.data.orderedIds)),
    );

  if (existing.length !== parsed.data.orderedIds.length) {
    return { success: false, error: "NOT_FOUND" };
  }

  await Promise.all(
    parsed.data.orderedIds.map((id, position) =>
      db.update(tasks).set({ position }).where(eq(tasks.id, id)),
    ),
  );

  revalidateTaskSurfaces();
  return { success: true, data: { count: parsed.data.orderedIds.length } };
}
