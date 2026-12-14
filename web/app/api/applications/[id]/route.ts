import { NextResponse } from "next/server";
import { isResponse, requireSubscribed } from "@/lib/guard";

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  const result = await requireSubscribed();
  if (isResponse(result)) return result;
  const { id } = await context.params;
  const app = result.user.applications.find((item) => item.id === id);
  if (!app) return NextResponse.json({ error: "Not found." }, { status: 404 });
  return NextResponse.json({
    application: {
      ...app,
      screenshot: app.screenshot ? `data:image/png;base64,${app.screenshot}` : null,
    },
  });
}
