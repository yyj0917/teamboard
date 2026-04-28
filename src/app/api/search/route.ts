import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { getActiveWorkspace } from "@/lib/workspace-context";
import { searchAll } from "@/server/queries/search";

export async function GET(request: Request): Promise<NextResponse> {
  const authResult = await requireAuth();
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: 401 });
  }

  const query = new URL(request.url).searchParams.get("q") ?? "";
  const active = await getActiveWorkspace(authResult.user.id);
  if (!active) {
    return NextResponse.json({ error: "WORKSPACE_NOT_FOUND" }, { status: 404 });
  }

  const data = await searchAll(active.workspace.id, authResult.user.id, query);
  return NextResponse.json({ data });
}
