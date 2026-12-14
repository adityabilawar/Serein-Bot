import { NextRequest, NextResponse } from "next/server";
import { isResponse, requireSubscribed } from "@/lib/guard";
import { searchAndQueue } from "@/lib/pipeline";
import { saveUser } from "@/lib/store";

export async function POST(request: NextRequest) {
  const result = await requireSubscribed();
  if (isResponse(result)) return result;
  const body = (await request.json()) as { text?: string };
  const text = (body.text || "").trim().slice(0, 500);
  const user = result.user;
  const now = new Date().toISOString();
  user.chat.push({ role: "user", text, at: now });
  const lower = text.toLowerCase();
  let reply = "I can find jobs, pause applying, approve the next item, skip a company, or tell you what needs attention.";

  if (/find|search|jobs/.test(lower)) {
    await searchAndQueue(user);
    reply = user.lastSearchNote || "Search finished.";
  } else if (/pause/.test(lower)) {
    user.preferences.paused = true;
    reply = "Applying is paused.";
  } else if (/resume|unpause/.test(lower)) {
    user.preferences.paused = false;
    reply = "Applying is resumed.";
  } else if (/attention|need/.test(lower)) {
    const items = user.applications.filter((app) => app.status === "needs_attention").slice(0, 5);
    reply = items.length
      ? items.map((app) => `${app.company}: ${app.title} — ${app.reason}`).join("\n")
      : "Nothing needs attention.";
  } else if (/submitted|how many|count/.test(lower)) {
    const submitted = user.applications.filter((app) => app.status === "submitted" && app.confirmed).length;
    const attention = user.applications.filter((app) => app.status === "needs_attention").length;
    const progress = user.applications.filter((app) => app.status === "in_progress" || app.status === "prepared").length;
    reply = `Submitted ${submitted}. Needs attention ${attention}. In progress ${progress}.`;
  } else if (/skip roles that don.?t sponsor|don.?t sponsor|do not sponsor/.test(lower)) {
    user.answers.sponsorshipFilter = "skip-no-sponsor";
    reply = "Saved. Listings that say they do not sponsor will be skipped when sponsorship is needed.";
  } else if (lower.startsWith("skip ")) {
    const name = text.slice(5).trim();
    user.answers.alwaysSkip = [user.answers.alwaysSkip, name].filter(Boolean).join(", ");
    reply = `Added ${name} to the skip list.`;
  } else if (/skipped|why/.test(lower)) {
    const items = user.applications.filter((app) => app.status === "skipped").slice(0, 6);
    reply = items.length ? items.map((app) => `${app.company}: ${app.reason}`).join("\n") : "No skipped jobs recorded.";
  } else if (/cap\s+(\d+)/.test(lower)) {
    const cap = Number(lower.match(/cap\s+(\d+)/)?.[1] || 10);
    user.preferences.dailyCap = Math.max(1, Math.min(50, cap));
    reply = `Daily application cap is now ${user.preferences.dailyCap}.`;
  }

  user.chat.push({ role: "assistant", text: reply, at: new Date().toISOString() });
  user.chat = user.chat.slice(-40);
  await saveUser(user);
  return NextResponse.json({ ok: true, reply, chat: user.chat });
}
