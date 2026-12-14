import { NextResponse } from "next/server";
import { isResponse, requireSubscribed } from "@/lib/guard";
import { searchAndQueue } from "@/lib/pipeline";

export async function POST() {
  const result = await requireSubscribed();
  if (isResponse(result)) return result;
  if (!result.user.preferencesComplete) {
    return NextResponse.json({ error: "Save job preferences first." }, { status: 400 });
  }
  const user = await searchAndQueue(result.user);
  return NextResponse.json({
    ok: true,
    note: user.lastSearchNote,
    jobs: user.jobs,
    missingToken: !process.env.APIFY_TOKEN,
  });
}
