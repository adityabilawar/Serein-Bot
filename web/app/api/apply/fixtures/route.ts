import { NextRequest, NextResponse } from "next/server";
import { isResponse, requireSubscribed } from "@/lib/guard";
import { runFixtureApplications } from "@/lib/pipeline";

export async function POST(request: NextRequest) {
  const result = await requireSubscribed();
  if (isResponse(result)) return result;
  const body = (await request.json().catch(() => ({}))) as { approved?: boolean };
  try {
    const user = await runFixtureApplications(result.user, Boolean(body.approved));
    return NextResponse.json({
      ok: true,
      note: user.lastSearchNote,
      results: user.applications.slice(0, 5).map((app) => ({ title: app.title, status: app.status, confirmed: app.confirmed, reason: app.reason })),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Fixture run failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
