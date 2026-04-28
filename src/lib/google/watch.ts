import { google } from "googleapis";
import { db } from "@/db";
import { googleSyncTokens } from "@/db/schema";
import { getGoogleClient } from "@/lib/google/client";

export type RegisterCalendarWatchResult = {
  channelId: string;
  resourceId?: string | null;
  expiresAt?: Date;
};

function getWebhookAddress(): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? process.env.AUTH_URL;
  if (!appUrl) {
    throw new Error("NEXT_PUBLIC_APP_URL is required for Google Calendar webhooks");
  }

  return new URL("/api/google/webhook", appUrl).href;
}

export async function registerCalendarWatch(
  userId: string,
  calendarId = "primary",
): Promise<RegisterCalendarWatchResult> {
  const token = process.env.GOOGLE_CALENDAR_WEBHOOK_TOKEN;
  if (!token) {
    throw new Error("GOOGLE_CALENDAR_WEBHOOK_TOKEN is not configured");
  }

  const auth = await getGoogleClient(userId);
  const calendar = google.calendar({ version: "v3", auth });
  const channelId = `user_${userId}_${calendarId}_${Date.now()}`;
  const response = await calendar.events.watch({
    calendarId,
    requestBody: {
      id: channelId,
      type: "web_hook",
      address: getWebhookAddress(),
      token,
      expiration: String(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });
  const expiresAt = response.data.expiration
    ? new Date(Number(response.data.expiration))
    : undefined;

  await db
    .insert(googleSyncTokens)
    .values({
      userId,
      calendarId,
      channelId,
      resourceId: response.data.resourceId,
      expiresAt,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [googleSyncTokens.userId, googleSyncTokens.calendarId],
      set: {
        channelId,
        resourceId: response.data.resourceId,
        expiresAt,
        updatedAt: new Date(),
      },
    });

  return { channelId, resourceId: response.data.resourceId, expiresAt };
}
