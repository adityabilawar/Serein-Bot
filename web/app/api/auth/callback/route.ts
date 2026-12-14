import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { appBaseUrl, credentials } from "@/lib/config";
import { writeSession } from "@/lib/session";
import { upsertUser } from "@/lib/store";

export async function GET(request: NextRequest) {
  if (!credentials().auth0) return NextResponse.redirect(new URL("/", appBaseUrl()));
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const jar = await cookies();
  const expected = jar.get("tja_oauth_state")?.value;
  if (!code || !state || !expected || state !== expected) {
    return NextResponse.redirect(new URL("/?error=auth", appBaseUrl()));
  }
  const tokenResponse = await fetch(`https://${process.env.AUTH0_DOMAIN}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      grant_type: "authorization_code",
      client_id: process.env.AUTH0_CLIENT_ID,
      client_secret: process.env.AUTH0_CLIENT_SECRET,
      code,
      redirect_uri: `${appBaseUrl()}/api/auth/callback`,
    }),
  });
  if (!tokenResponse.ok) return NextResponse.redirect(new URL("/?error=token", appBaseUrl()));
  const tokens = (await tokenResponse.json()) as { access_token?: string };
  const profileResponse = await fetch(`https://${process.env.AUTH0_DOMAIN}/userinfo`, {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });
  if (!profileResponse.ok) return NextResponse.redirect(new URL("/?error=profile", appBaseUrl()));
  const profile = (await profileResponse.json()) as { sub: string; email?: string; name?: string };
  const user = await upsertUser({
    id: profile.sub,
    email: profile.email || "",
    name: profile.name || profile.email || "Student",
    localSetup: false,
  });
  await writeSession({ userId: user.id, email: user.email, name: user.name });
  const next = !user.subscribed ? "/subscribe" : !user.onboardingComplete ? "/onboarding" : !user.preferencesComplete ? "/preferences" : "/dashboard";
  return NextResponse.redirect(new URL(next, appBaseUrl()));
}
