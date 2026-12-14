import { NextRequest, NextResponse } from "next/server";
import { isResponse, requireSubscribed } from "@/lib/guard";
import { queuePractice } from "@/lib/pipeline";

export async function POST(request: NextRequest) {
  const result = await requireSubscribed();
  if (isResponse(result)) return result;
  const body = (await request.json().catch(() => ({}))) as { submitIfAllowed?: boolean };
  try {
    const user = await queuePractice(result.user, Boolean(body.submitIfAllowed));
    return NextResponse.json({ ok: true, status: user.session?.status, note: user.lastSearchNote });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Practice run failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
