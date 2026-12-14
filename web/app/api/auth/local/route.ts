import { NextResponse } from "next/server";
import { credentials } from "@/lib/config";
import { writeSession } from "@/lib/session";
import { upsertUser } from "@/lib/store";

export async function POST() {
  if (credentials().auth0) {
    return NextResponse.json({ error: "Auth0 is configured. Use Auth0 login." }, { status: 400 });
  }
  const user = await upsertUser({
    id: "local-setup",
    email: "local-setup@localhost",
    name: "Local setup",
    localSetup: true,
  });
  await writeSession({ userId: user.id, email: user.email, name: user.name });
  const next = !user.subscribed ? "/subscribe" : !user.onboardingComplete ? "/onboarding" : !user.preferencesComplete ? "/preferences" : "/dashboard";
  return NextResponse.json({ ok: true, next });
}
