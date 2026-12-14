import { fetchJobs, buildApifyInput } from "./apify";
import { practiceAnswers, runApplication, runPracticeApplication } from "./applier";
import { classifyJob, postingAge, resumeForRole } from "./match";
import { saveUser } from "./store";
import type { ApplicationRecord, JobRecord, UserRecord } from "./types";

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function companyCounts(user: UserRecord): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const app of user.applications) {
    if (app.status === "skipped") continue;
    const key = app.company.trim().toLowerCase();
    counts[key] = (counts[key] || 0) + 1;
  }
  return counts;
}

function underDailyCap(user: UserRecord): boolean {
  const cap = user.preferences.dailyCap || 10;
  if (!user.appliedToday || user.appliedToday.date !== today()) return true;
  return user.appliedToday.count < cap;
}

function noteSubmitted(user: UserRecord) {
  const count = user.appliedToday?.date === today() ? user.appliedToday.count + 1 : 1;
  user.appliedToday = { date: today(), count };
}

export async function applyToJob(
  user: UserRecord,
  app: ApplicationRecord,
  options: { approved?: boolean },
): Promise<ApplicationRecord> {
  if (user.preferences.paused) {
    app.status = "needs_attention";
    app.reason = "Applying is paused.";
    app.updatedAt = new Date().toISOString();
    return app;
  }
  if (!underDailyCap(user) && !options.approved) {
    app.status = "needs_attention";
    app.reason = `Daily cap of ${user.preferences.dailyCap} reached.`;
    app.updatedAt = new Date().toISOString();
    return app;
  }

  const auto = user.preferences.mode === "auto" && user.answers.reviewFirst !== "Review each application first";
  const submit = Boolean(options.approved) || auto;
  app.status = "in_progress";
  app.updatedAt = new Date().toISOString();

  const session = await runApplication(user, app.applyUrl, `${app.company} — ${app.title}`, {
    submitIfAllowed: submit,
    forceSubmit: Boolean(options.approved),
    applicationId: app.id,
    practice: app.practice,
  });
  user.session = session;
  app.screenshot = session.screenshot;
  app.answersSent = practiceAnswers(user);
  app.updatedAt = new Date().toISOString();
  app.reason = session.steps.at(-1)?.detail || app.reason;
  if (session.status === "submitted") {
    app.status = "submitted";
    app.confirmed = true;
    noteSubmitted(user);
  } else {
    app.status = "needs_attention";
    app.confirmed = false;
  }
  return app;
}

export async function searchAndQueue(user: UserRecord): Promise<UserRecord> {
  const input = buildApifyInput(user.preferences, user.seenJobIds);
  const result = await fetchJobs(input);
  if (result.missingToken || result.error) {
    user.lastSearchNote = result.error || "Job search could not run.";
    user.jobs = [];
    await saveUser(user);
    return user;
  }

  const counts = companyCounts(user);
  const kept: JobRecord[] = [];
  const skipped: ApplicationRecord[] = [];
  for (const job of result.jobs) {
    const verdict = classifyJob(job, user, counts);
    job.matchNote = verdict.note;
    if (!verdict.keep) {
      skipped.push({
        id: `skip-${job.id}-${Date.now()}`,
        userId: user.id,
        jobId: job.id,
        company: job.company,
        title: job.title,
        applyUrl: job.apply_url,
        status: "skipped",
        reason: verdict.note,
        practice: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        fitReason: verdict.note,
        postingAge: postingAge(job),
      });
      continue;
    }
    kept.push(job);
    const key = job.company.trim().toLowerCase();
    counts[key] = (counts[key] || 0) + 1;

    const review =
      user.preferences.mode !== "auto" ||
      verdict.needsAttention ||
      user.answers.reviewFirst === "Review each application first";
    const app: ApplicationRecord = {
      id: `app-${job.id}`,
      userId: user.id,
      jobId: job.id,
      company: job.company,
      title: job.title,
      applyUrl: job.apply_url,
      status: "needs_attention",
      reason: review ? `${verdict.note} Waiting for your approval.` : verdict.note,
      practice: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      answersSent: practiceAnswers(user),
      resumeUsed: resumeForRole(user, job),
      fitReason: verdict.note,
      postingAge: postingAge(job),
      confirmed: false,
    };
    if (!user.applications.some((existing) => existing.jobId === job.id && existing.status !== "skipped")) {
      if (review) {
        user.applications.unshift(app);
      } else {
        await applyToJob(user, app, { approved: false });
        user.applications.unshift(app);
      }
    }
  }
  user.jobs = kept;
  user.applications = [...skipped.slice(0, 20), ...user.applications].slice(0, 200);
  user.seenJobIds = Array.from(new Set([...user.seenJobIds, ...result.jobs.map((job) => job.id)])).slice(-10000);
  user.lastSearchNote = `Found ${result.jobs.length} listings. ${kept.length} matched your filters.`;
  await saveUser(user);
  return user;
}

export async function queuePractice(user: UserRecord, submitIfAllowed: boolean): Promise<UserRecord> {
  if (user.preferences.paused) {
    user.lastSearchNote = "Applying is paused.";
    await saveUser(user);
    return user;
  }
  if (!underDailyCap(user)) {
    user.lastSearchNote = `Daily cap of ${user.preferences.dailyCap} reached.`;
    await saveUser(user);
    return user;
  }
  const session = await runPracticeApplication(user, "Practice application (local form)", { submitIfAllowed });
  user.session = session;
  const app: ApplicationRecord = {
    id: session.id,
    userId: user.id,
    jobId: session.id,
    company: "Practice form",
    title: session.jobLabel,
    applyUrl: "http://127.0.0.1:3000/practice/apply",
    status: session.status,
    reason: session.steps.at(-1)?.detail || "",
    practice: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    answersSent: practiceAnswers(user),
    resumeUsed: user.resumeName || "Uploaded resume",
    fitReason: "Local practice form used to show the computer-use run.",
    postingAge: "Practice",
    confirmed: session.status === "submitted",
    screenshot: session.screenshot,
  };
  user.applications.unshift(app);
  if (session.status === "submitted") noteSubmitted(user);
  await saveUser(user);
  return user;
}

const FIXTURES = [
  { kind: "standard", title: "Fixture software internship" },
  { kind: "login", title: "Fixture login wall" },
  { kind: "captcha", title: "Fixture captcha" },
  { kind: "unknown", title: "Fixture unknown question" },
  { kind: "noconfirm", title: "Fixture without confirmation" },
] as const;

export async function runFixtureApplications(user: UserRecord, approved: boolean): Promise<UserRecord> {
  for (const fixture of FIXTURES) {
    const app: ApplicationRecord = {
      id: `fixture-${fixture.kind}-${Date.now()}`,
      userId: user.id,
      jobId: `fixture-${fixture.kind}`,
      company: "Saved fixture",
      title: fixture.title,
      applyUrl: `http://127.0.0.1:3000/fixtures/apply/${fixture.kind}`,
      status: "in_progress",
      reason: "Saved fixture page used for verification.",
      practice: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      answersSent: practiceAnswers(user),
      resumeUsed: user.resumeName || "Uploaded resume",
      fitReason: "Local fixture, not a live employer listing.",
      postingAge: "Fixture",
      confirmed: false,
    };
    await applyToJob(user, app, { approved });
    user.applications.unshift(app);
  }
  user.lastSearchNote = "Ran saved fixture applications. No employer site was opened.";
  await saveUser(user);
  return user;
}
