"use server";

import { and, eq } from "drizzle-orm";
import { google } from "googleapis";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import type { WorkspaceMember } from "@/db/schema";
import { activities, type Event, events } from "@/db/schema";
import { requireAuth } from "@/lib/auth-helpers";
import { getGoogleClient } from "@/lib/google/client";
import { toGoogleEventBody } from "@/lib/google/event-mapper";
import { canDeleteEvent, canEditEvent } from "@/lib/permissions";
import { createEventInput, deleteEventInput, updateEventInput } from "@/lib/validations/events";
import { getActiveWorkspace } from "@/lib/workspace-context";

type ActionResult<T> =
  | { success: true; data: T; warning?: string }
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

function revalidateEventSurfaces(): void {
  revalidatePath("/dashboard");
  revalidatePath("/calendar");
}

async function createGoogleEvent(userId: string, event: Event): Promise<Partial<Event> | null> {
  const auth = await getGoogleClient(userId);
  const calendar = google.calendar({ version: "v3", auth });
  const response = await calendar.events.insert({
    calendarId: "primary",
    requestBody: toGoogleEventBody(event),
  });

  if (!response.data.id) {
    return null;
  }

  return {
    source: "google",
    googleCalendarId: "primary",
    googleEventId: response.data.id,
    googleEtag: response.data.etag,
    googleSyncedAt: new Date(),
  };
}

async function updateGoogleEvent(userId: string, event: Event): Promise<Partial<Event> | null> {
  if (!event.googleEventId) {
    return null;
  }

  const auth = await getGoogleClient(userId);
  const calendar = google.calendar({ version: "v3", auth });
  const response = await calendar.events.update({
    calendarId: event.googleCalendarId ?? "primary",
    eventId: event.googleEventId,
    requestBody: toGoogleEventBody(event),
  });

  return {
    googleEtag: response.data.etag,
    googleSyncedAt: new Date(),
  };
}

async function deleteGoogleEvent(userId: string, event: Event): Promise<void> {
  if (!event.googleEventId) {
    return;
  }

  const auth = await getGoogleClient(userId);
  const calendar = google.calendar({ version: "v3", auth });
  await calendar.events.delete({
    calendarId: event.googleCalendarId ?? "primary",
    eventId: event.googleEventId,
  });
}

export async function createEvent(rawInput: unknown): Promise<ActionResult<Event>> {
  const context = await getActionContext();
  if (!context.success) {
    return { success: false, error: context.error };
  }

  const parsed = createEventInput.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: "INVALID_INPUT", message: parsed.error.message };
  }

  const { syncToGoogle, ...input } = parsed.data;
  const [event] = await db
    .insert(events)
    .values({
      ...input,
      workspaceId: context.workspaceId,
      creatorId: context.userId,
      source: "native",
    })
    .returning();

  if (!event) {
    return { success: false, error: "CREATE_FAILED" };
  }

  await db.insert(activities).values({
    workspaceId: context.workspaceId,
    actorId: context.userId,
    action: "created",
    targetType: "event",
    targetId: event.id,
    metadata: { title: event.title },
  });

  let savedEvent = event;
  let warning: string | undefined;
  if (syncToGoogle) {
    try {
      const googlePatch = await createGoogleEvent(context.userId, event);
      if (googlePatch) {
        const [updated] = await db
          .update(events)
          .set(googlePatch)
          .where(eq(events.id, event.id))
          .returning();
        savedEvent = updated ?? event;
      }
    } catch {
      warning = "GOOGLE_SYNC_FAILED";
    }
  }

  revalidateEventSurfaces();
  return { success: true, data: savedEvent, warning };
}

export async function updateEvent(rawInput: unknown): Promise<ActionResult<Event>> {
  const context = await getActionContext();
  if (!context.success) {
    return { success: false, error: context.error };
  }

  const parsed = updateEventInput.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: "INVALID_INPUT", message: parsed.error.message };
  }

  const { id, syncToGoogle: _syncToGoogle, ...patch } = parsed.data;
  const [existing] = await db
    .select()
    .from(events)
    .where(and(eq(events.id, id), eq(events.workspaceId, context.workspaceId)))
    .limit(1);

  if (!existing) {
    return { success: false, error: "NOT_FOUND" };
  }
  if (!canEditEvent(context.member, existing)) {
    return { success: false, error: "FORBIDDEN" };
  }

  const [event] = await db.update(events).set(patch).where(eq(events.id, id)).returning();
  if (!event) {
    return { success: false, error: "UPDATE_FAILED" };
  }

  await db.insert(activities).values({
    workspaceId: context.workspaceId,
    actorId: context.userId,
    action: "updated",
    targetType: "event",
    targetId: event.id,
    metadata: { title: event.title },
  });

  let savedEvent = event;
  let warning: string | undefined;
  if (_syncToGoogle !== false && event.googleEventId) {
    try {
      const googlePatch = await updateGoogleEvent(context.userId, event);
      if (googlePatch) {
        const [updated] = await db
          .update(events)
          .set(googlePatch)
          .where(eq(events.id, event.id))
          .returning();
        savedEvent = updated ?? event;
      }
    } catch {
      warning = "GOOGLE_SYNC_FAILED";
    }
  }

  revalidateEventSurfaces();
  return { success: true, data: savedEvent, warning };
}

export async function deleteEvent(rawInput: unknown): Promise<ActionResult<{ id: string }>> {
  const context = await getActionContext();
  if (!context.success) {
    return { success: false, error: context.error };
  }

  const parsed = deleteEventInput.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: "INVALID_INPUT", message: parsed.error.message };
  }

  const [existing] = await db
    .select()
    .from(events)
    .where(and(eq(events.id, parsed.data.id), eq(events.workspaceId, context.workspaceId)))
    .limit(1);

  if (!existing) {
    return { success: false, error: "NOT_FOUND" };
  }
  if (!canDeleteEvent(context.member, existing)) {
    return { success: false, error: "FORBIDDEN" };
  }

  let warning: string | undefined;
  try {
    await deleteGoogleEvent(context.userId, existing);
  } catch {
    warning = "GOOGLE_SYNC_FAILED";
  }

  await db.delete(events).where(eq(events.id, existing.id));
  await db.insert(activities).values({
    workspaceId: context.workspaceId,
    actorId: context.userId,
    action: "deleted",
    targetType: "event",
    targetId: existing.id,
    metadata: { title: existing.title },
  });

  revalidateEventSurfaces();
  return { success: true, data: { id: existing.id }, warning };
}
