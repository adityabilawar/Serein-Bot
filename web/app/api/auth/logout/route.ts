import { NextResponse } from "next/server";
import { appBaseUrl } from "@/lib/config";
import { clearSession } from "@/lib/session";

export async function POST() {
  await clearSession();
  return NextResponse.redirect(new URL("/", appBaseUrl()));
}
