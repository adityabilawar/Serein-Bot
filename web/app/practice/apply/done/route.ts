import { NextResponse } from "next/server";

export async function POST() {
  return new NextResponse(
    `<!doctype html><html><body><main><h1>Practice application</h1><p data-practice-confirmed="true">Practice application received.</p></main></body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
}
