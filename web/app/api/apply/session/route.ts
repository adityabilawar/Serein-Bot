import { NextResponse } from "next/server";
import { isResponse, requireSubscribed } from "@/lib/guard";

export async function GET() {
  const result = await requireSubscribed();
  if (isResponse(result)) return result;
  const session = result.user.session;
  if (!session) return NextResponse.json({ session: null });
  return NextResponse.json({
    session: {
      ...session,
      screenshot: session.screenshot ? `data:image/png;base64,${session.screenshot}` : null,
    },
  });
}
