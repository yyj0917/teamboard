import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { getActiveWorkspace } from "@/lib/workspace-context";
import { getMonthEvents } from "@/server/queries/events";

export async function GET(request: Request): Promise<NextResponse> {
  const authResult = await requireAuth();
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: 401 });
  }

  const url = new URL(request.url);
  const year = Number(url.searchParams.get("year"));
  const month = Number(url.searchParams.get("month"));

  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  }

  const active = await getActiveWorkspace(authResult.user.id);
  if (!active) {
    return NextResponse.json({ error: "WORKSPACE_NOT_FOUND" }, { status: 404 });
  }

  const data = await getMonthEvents(active.workspace.id, year, month);
  return NextResponse.json({ data });
}
