import { NextRequest, NextResponse } from "next/server";
import { practiceAnswers, runPracticeApplication } from "@/lib/applier";
import { isResponse, requireSubscribed } from "@/lib/guard";
import { saveUser } from "@/lib/store";

export async function POST(request: NextRequest) {
  const result = await requireSubscribed();
  if (isResponse(result)) return result;
  const body = (await request.json()) as { action?: string; applicationId?: string; answerKey?: string; answerValue?: string };
  const user = result.user;
  const app = user.applications.find((item) => item.id === body.applicationId) || user.applications.find((item) => item.status === "needs_attention");

  if (body.action === "pause") {
    if (user.session) {
      user.session.paused = true;
      user.session.status = "needs_attention";
      user.session.steps.push({ at: new Date().toISOString(), action: "pause", detail: "Paused from the computer-use screen." });
      user.session.updatedAt = new Date().toISOString();
    }
    if (app && app.status === "in_progress") {
      app.status = "needs_attention";
      app.reason = "Paused from the computer-use screen.";
      app.updatedAt = new Date().toISOString();
    }
    await saveUser(user);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "skip" && app) {
    app.status = "skipped";
    app.reason = "Skipped from the computer-use screen.";
    app.updatedAt = new Date().toISOString();
    if (user.session) {
      user.session.status = "skipped";
      user.session.steps.push({ at: new Date().toISOString(), action: "skip", detail: "Skipped this application." });
    }
    await saveUser(user);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "answer" && body.answerKey && typeof body.answerValue === "string") {
    user.answers[body.answerKey] = body.answerValue.slice(0, 2000);
    await saveUser(user);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "approve" && app) {
    if (app.practice) {
      const session = await runPracticeApplication(user, app.title, { submitIfAllowed: true, forceSubmit: true, applicationId: app.id });
      // Approval explicitly allows the practice submit even when the saved mode is review-first.
      user.session = session;
      app.status = session.status === "submitted" || session.status === "needs_attention" ? session.status : "needs_attention";
      if (session.status !== "submitted") {
        app.status = "needs_attention";
        app.reason = session.steps.at(-1)?.detail || "Practice approval could not confirm submission.";
      } else {
        app.status = "submitted";
        app.confirmed = true;
        app.reason = "Practice form confirmed after your approval.";
        app.screenshot = session.screenshot;
        app.answersSent = practiceAnswers(user);
      }
      app.updatedAt = new Date().toISOString();
      await saveUser(user);
      return NextResponse.json({ ok: true, status: app.status });
    }
    app.status = "prepared";
    app.confirmed = false;
    app.reason = "Approved and prepared from confirmed answers. Not marked submitted, because no employer confirmation was received and live submission is disabled.";
    app.answersSent = practiceAnswers(user);
    app.updatedAt = new Date().toISOString();
    await saveUser(user);
    return NextResponse.json({ ok: true, status: app.status });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
