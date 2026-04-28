import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { syncCalendarChanges } from "@/lib/google/calendar-sync";

export async function POST(): Promise<NextResponse> {
  const authResult = await requireAuth();
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: 401 });
  }

  try {
    const data = await syncCalendarChanges(authResult.user.id);
    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json(
      { error: "GOOGLE_SYNC_FAILED", message: error instanceof Error ? error.message : undefined },
      { status: 500 },
    );
  }
}
