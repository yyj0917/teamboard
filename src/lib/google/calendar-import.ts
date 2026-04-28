import { and, eq } from "drizzle-orm";
import { type calendar_v3, google } from "googleapis";
import { db } from "@/db";
import { events, googleSyncTokens } from "@/db/schema";
import { getGoogleClient } from "@/lib/google/client";
import { fromGoogleEventDate } from "@/lib/google/event-mapper";
import { registerCalendarWatch } from "@/lib/google/watch";
import { getPersonalWorkspace } from "@/server/queries/workspaces";

type ImportInitialEventsOptions = {
  rangeDays?: number;
  pastDays?: number;
  calendarId?: string;
  registerWatch?: boolean;
};

export type ImportInitialEventsResult = {
  imported: number;
  skipped: number;
  calendarId: string;
  watchRegistered: boolean;
};

function getTimeBounds(pastDays: number, rangeDays: number): { timeMin: string; timeMax: string } {
  const now = new Date();
  const min = new Date(now);
  min.setDate(now.getDate() - pastDays);
  const max = new Date(now);
  max.setDate(now.getDate() + rangeDays);

  return { timeMin: min.toISOString(), timeMax: max.toISOString() };
}

async function upsertGoogleEvent(params: {
  userId: string;
  workspaceId: string;
  calendarId: string;
  googleEvent: calendar_v3.Schema$Event;
}): Promise<boolean> {
  if (!params.googleEvent.id || params.googleEvent.status === "cancelled") {
    return false;
  }

  const date = fromGoogleEventDate(params.googleEvent);
  if (!date) {
    return false;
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
      googleEventId: params.googleEvent.id,
      googleCalendarId: params.calendarId,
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

  return true;
}

export async function importInitialEvents(
  userId: string,
  options: ImportInitialEventsOptions = {},
): Promise<ImportInitialEventsResult> {
  const calendarId = options.calendarId ?? "primary";
  const workspace = await getPersonalWorkspace(userId);
  if (!workspace) {
    throw new Error("WORKSPACE_NOT_FOUND");
  }

  const auth = await getGoogleClient(userId);
  const calendar = google.calendar({ version: "v3", auth });
  const { timeMin, timeMax } = getTimeBounds(options.pastDays ?? 30, options.rangeDays ?? 90);
  let pageToken: string | undefined;
  let imported = 0;
  let skipped = 0;
  let nextSyncToken: string | undefined;

  do {
    const response = await calendar.events.list({
      calendarId,
      timeMin,
      timeMax,
      singleEvents: true,
      showDeleted: true,
      maxResults: 250,
      pageToken,
    });

    for (const googleEvent of response.data.items ?? []) {
      const saved = await upsertGoogleEvent({
        userId,
        workspaceId: workspace.id,
        calendarId,
        googleEvent,
      });
      if (saved) {
        imported += 1;
      } else {
        skipped += 1;
      }
    }

    pageToken = response.data.nextPageToken ?? undefined;
    nextSyncToken = response.data.nextSyncToken ?? nextSyncToken;
  } while (pageToken);

  await db
    .insert(googleSyncTokens)
    .values({
      userId,
      calendarId,
      syncToken: nextSyncToken,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [googleSyncTokens.userId, googleSyncTokens.calendarId],
      set: { syncToken: nextSyncToken, updatedAt: new Date() },
    });

  let watchRegistered = false;
  if (options.registerWatch !== false) {
    watchRegistered = await registerCalendarWatch(userId, calendarId)
      .then(() => true)
      .catch(() => false);
  }

  return { imported, skipped, calendarId, watchRegistered };
}

export async function hasImportedCalendar(
  userId: string,
  calendarId = "primary",
): Promise<boolean> {
  const [row] = await db
    .select({ syncToken: googleSyncTokens.syncToken })
    .from(googleSyncTokens)
    .where(and(eq(googleSyncTokens.userId, userId), eq(googleSyncTokens.calendarId, calendarId)))
    .limit(1);

  return Boolean(row?.syncToken);
}
