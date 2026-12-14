import { NextResponse } from "next/server";
import { readSession } from "./session";
import { getUser, saveUser } from "./store";
import type { UserRecord } from "./types";

export async function requireUser(): Promise<{ user: UserRecord } | NextResponse> {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const user = await getUser(session.userId);
  if (!user) return NextResponse.json({ error: "Session user was not found." }, { status: 401 });
  return { user };
}

export function isResponse(value: { user: UserRecord } | NextResponse): value is NextResponse {
  return value instanceof NextResponse;
}

export async function requireSubscribed(): Promise<{ user: UserRecord } | NextResponse> {
  const result = await requireUser();
  if (isResponse(result)) return result;
  if (!result.user.subscribed) {
    return NextResponse.json({ error: "A subscription is required." }, { status: 402 });
  }
  return result;
}

export { saveUser };
