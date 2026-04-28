import { NextResponse } from "next/server";
import { syncCalendarChanges } from "@/lib/google/calendar-sync";

function parseUserId(channelId: string | null): string | null {
  if (!channelId?.startsWith("user_")) {
    return null;
  }

  const rest = channelId.slice("user_".length);
  return rest.split("_primary_")[0] ?? null;
}

export async function POST(request: Request): Promise<NextResponse> {
  const expectedToken = process.env.GOOGLE_CALENDAR_WEBHOOK_TOKEN;
  const token = request.headers.get("x-goog-channel-token");

  if (!expectedToken || token !== expectedToken) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const resourceState = request.headers.get("x-goog-resource-state");
  if (resourceState === "sync") {
    return NextResponse.json({ ok: true });
  }

  const userId = parseUserId(request.headers.get("x-goog-channel-id"));
  if (!userId) {
    return NextResponse.json({ error: "INVALID_CHANNEL" }, { status: 400 });
  }

  void syncCalendarChanges(userId).catch((error: unknown) => {
    console.error("Google Calendar webhook sync failed", error);
  });

  return NextResponse.json({ ok: true });
}
