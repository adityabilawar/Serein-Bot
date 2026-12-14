import { NextResponse } from "next/server";
import { credentials, missingCredentials } from "@/lib/config";
import { isResponse, requireUser } from "@/lib/guard";
import { storageMode } from "@/lib/store";

export async function GET() {
  const result = await requireUser();
  if (isResponse(result)) return result;
  const user = result.user;
  return NextResponse.json({
    user: {
      ...user,
      session: user.session
        ? { ...user.session, screenshot: user.session.screenshot ? true : undefined }
        : undefined,
      applications: user.applications.map((app) => ({ ...app, screenshot: app.screenshot ? true : undefined })),
    },
    setup: {
      missing: missingCredentials(),
      credentials: credentials(),
      storage: storageMode(),
    },
  });
}
