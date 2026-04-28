import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { fetchOgMetadata } from "@/lib/og-fetch";

export async function GET(request: Request): Promise<NextResponse> {
  const authResult = await requireAuth();
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: 401 });
  }

  const url = new URL(request.url).searchParams.get("url");
  if (!url) {
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  }

  try {
    const parsed = new URL(url);
    if (!["http:", "https:"].includes(parsed.protocol)) {
      return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
    }

    const data = await fetchOgMetadata(parsed.href);
    return NextResponse.json({ data });
  } catch {
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  }
}
