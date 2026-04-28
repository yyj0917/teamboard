import { and, eq } from "drizzle-orm";
import { type calendar_v3, google } from "googleapis";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { events, googleSyncTokens } from "@/db/schema";
import { importInitialEvents } from "@/lib/google/calendar-import";
import { getGoogleClient } from "@/lib/google/client";
import { fromGoogleEventDate } from "@/lib/google/event-mapper";
import { getPersonalWorkspace } from "@/server/queries/workspaces";

export type SyncCalendarChangesResult = {
  addedOrUpdated: number;
  deleted: number;
  skipped: number;
  fullImport: boolean;
};

async function syncOneEvent(params: {
  userId: string;
  workspaceId: string;
  calendarId: string;
  googleEvent: calendar_v3.Schema$Event;
}): Promise<"saved" | "deleted" | "skipped"> {
  if (!params.googleEvent.id) {
    return "skipped";
  }

  if (params.googleEvent.status === "cancelled") {
    await db
      .delete(events)
      .where(
        and(
          eq(events.googleCalendarId, params.calendarId),
          eq(events.googleEventId, params.googleEvent.id),
        ),
      );
    return "deleted";
  }

  const date = fromGoogleEventDate(params.googleEvent);
  if (!date) {
    return "skipped";
  }

  await db
    .insert(events)
    .values({
      workspaceId: params.workspaceId,
      creatorId: params.userId,
      title: params.googleEvent.summary || "(제목 없음)",
      description: params.googleEvent.description,
      location: params.googleEvent.location,
      startAt: date.startAt,
      endAt: date.endAt,
      allDay: date.allDay,
      source: "google",
      googleCalendarId: params.calendarId,
      googleEventId: params.googleEvent.id,
      googleEtag: params.googleEvent.etag,
      googleSyncedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [events.googleCalendarId, events.googleEventId],
      set: {
        title: params.googleEvent.summary || "(제목 없음)",
        description: params.googleEvent.description,
        location: params.googleEvent.location,
        startAt: date.startAt,
        endAt: date.endAt,
        allDay: date.allDay,
        source: "google",
        googleEtag: params.googleEvent.etag,
        googleSyncedAt: new Date(),
      },
    });

  return "saved";
}

export async function syncCalendarChanges(
  userId: string,
  calendarId = "primary",
): Promise<SyncCalendarChangesResult> {
  const workspace = await getPersonalWorkspace(userId);
  if (!workspace) {
    throw new Error("WORKSPACE_NOT_FOUND");
  }

  const [tokenRow] = await db
    .select()
    .from(googleSyncTokens)
    .where(and(eq(googleSyncTokens.userId, userId), eq(googleSyncTokens.calendarId, calendarId)))
    .limit(1);

  if (!tokenRow?.syncToken) {
    const result = await importInitialEvents(userId, { calendarId, registerWatch: false });
    return {
      addedOrUpdated: result.imported,
      deleted: 0,
      skipped: result.skipped,
      fullImport: true,
    };
  }

  const auth = await getGoogleClient(userId);
  const calendar = google.calendar({ version: "v3", auth });
  let pageToken: string | undefined;
  let syncToken: string | undefined = tokenRow.syncToken;
  let addedOrUpdated = 0;
  let deleted = 0;
  let skipped = 0;

  try {
    do {
      const response = (await calendar.events.list({
        calendarId,
        syncToken,
        pageToken,
        showDeleted: true,
        maxResults: 250,
      })) as { data: calendar_v3.Schema$Events };

      for (const googleEvent of response.data.items ?? []) {
        const result = await syncOneEvent({
          userId,
          workspaceId: workspace.id,
          calendarId,
          googleEvent,
        });

        if (result === "saved") {
          addedOrUpdated += 1;
        } else if (result === "deleted") {
          deleted += 1;
        } else {
          skipped += 1;
        }
      }

      pageToken = response.data.nextPageToken ?? undefined;
      syncToken = response.data.nextSyncToken ?? syncToken;
    } while (pageToken);
  } catch (error) {
    const status = typeof error === "object" && error && "code" in error ? error.code : undefined;
    if (status === 410) {
      const result = await importInitialEvents(userId, { calendarId, registerWatch: false });
      return {
        addedOrUpdated: result.imported,
        deleted: 0,
        skipped: result.skipped,
        fullImport: true,
      };
    }

    throw error;
  }

  await db
    .update(googleSyncTokens)
    .set({ syncToken, updatedAt: new Date() })
    .where(and(eq(googleSyncTokens.userId, userId), eq(googleSyncTokens.calendarId, calendarId)));

  revalidatePath("/dashboard");
  revalidatePath("/calendar");

  return { addedOrUpdated, deleted, skipped, fullImport: false };
}
