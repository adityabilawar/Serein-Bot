import { NextRequest, NextResponse } from "next/server";

export async function POST(_request: NextRequest, context: { params: Promise<{ kind: string }> }) {
  const { kind } = await context.params;
  if (kind === "noconfirm") {
    return new NextResponse("<!doctype html><html><body><h1>Saved</h1><p>The form was posted.</p></body></html>", {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }
  return new NextResponse(
    `<!doctype html><html><body><h1>Application received</h1><p data-application-confirmed="true">Thank you for applying. Application received.</p></body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
}
