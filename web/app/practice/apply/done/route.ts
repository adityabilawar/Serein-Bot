import { NextResponse } from "next/server";

export async function POST() {
  return new NextResponse(
    `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>
      body{margin:0;font-family:"Segoe UI",system-ui,sans-serif;background:#f3f6f4;color:#14211c}
      main{max-width:560px;margin:48px auto;background:#fff;border:1px solid #d5dfd9;border-radius:16px;padding:28px}
      h1{margin:0 0 8px;font-size:28px}
      p{margin:0;color:#0f6a4a;font-weight:650}
    </style></head><body><main><h1>Practice application</h1><p data-practice-confirmed="true">Practice application received.</p></main></body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
}
