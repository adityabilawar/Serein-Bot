import { randomBytes } from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { appBaseUrl, credentials } from "@/lib/config";

export async function GET() {
  if (!credentials().auth0) {
    return NextResponse.redirect(new URL("/?setup=auth0", appBaseUrl()));
  }
  const state = randomBytes(16).toString("hex");
  const jar = await cookies();
  jar.set("tja_oauth_state", state, { httpOnly: true, sameSite: "lax", path: "/" });
  const url = new URL(`https://${process.env.AUTH0_DOMAIN}/authorize`);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", process.env.AUTH0_CLIENT_ID!);
  url.searchParams.set("redirect_uri", `${appBaseUrl()}/api/auth/callback`);
  url.searchParams.set("scope", "openid profile email");
  url.searchParams.set("state", state);
  return NextResponse.redirect(url);
}
