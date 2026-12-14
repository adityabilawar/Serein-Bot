import { NextRequest, NextResponse } from "next/server";
import { isResponse, requireSubscribed } from "@/lib/guard";
import { searchAndQueue } from "@/lib/pipeline";
import { saveUser } from "@/lib/store";
import { defaultPreferences, type Preferences } from "@/lib/types";

export async function POST(request: NextRequest) {
  const result = await requireSubscribed();
  if (isResponse(result)) return result;
  const body = (await request.json()) as Partial<Preferences> & { complete?: boolean };
  const current = { ...defaultPreferences(), ...result.user.preferences };
  const levels = (body.levels || current.levels).filter((level) => level === "internship" || level === "new_grad");
  const families = (body.families || current.families).filter((family) => ["swe", "ai", "fde", "quant"].includes(family));
  result.user.preferences = {
    ...current,
    levels: levels.length ? levels : current.levels,
    families: families.length ? families : current.families,
    includePm: Boolean(body.includePm ?? current.includePm),
    country: body.country === "CA" || body.country === "all" || body.country === "US" ? body.country : current.country,
    mode: body.mode === "auto" || body.mode === "approve" || body.mode === "filter" ? body.mode : current.mode,
    location: typeof body.location === "string" ? body.location.slice(0, 200) : current.location,
    skipLocations: typeof body.skipLocations === "string" ? body.skipLocations.slice(0, 500) : current.skipLocations,
    minPay: typeof body.minPay === "string" ? body.minPay.slice(0, 80) : current.minPay,
    companyTiers: typeof body.companyTiers === "string" ? body.companyTiers.slice(0, 1000) : current.companyTiers,
    paused: Boolean(body.paused ?? current.paused),
    dailyCap: Math.max(1, Math.min(50, Number(body.dailyCap ?? current.dailyCap) || 10)),
    perCompanyCap: Math.max(1, Math.min(10, Number(body.perCompanyCap ?? current.perCompanyCap) || 2)),
    roleExclusions: typeof body.roleExclusions === "string" ? body.roleExclusions.slice(0, 500) : current.roleExclusions,
  };
  if (body.complete) result.user.preferencesComplete = true;
  await saveUser(result.user);
  if (body.complete) await searchAndQueue(result.user);
  return NextResponse.json({ ok: true, next: "/dashboard", note: result.user.lastSearchNote });
}
