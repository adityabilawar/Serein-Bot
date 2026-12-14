import { fetchJobs, buildApifyInput } from "./apify";
import { guardRealApplication, practiceAnswers, runPracticeApplication } from "./applier";
import { classifyJob, postingAge, resumeForRole } from "./match";
import { saveUser } from "./store";
import type { ApplicationRecord, UserRecord } from "./types";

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
  const kept = [];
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

    const review = user.preferences.mode !== "auto" || verdict.needsAttention || user.answers.reviewFirst === "Review each application first";
    const app: ApplicationRecord = {
      id: `app-${job.id}`,
      userId: user.id,
      jobId: job.id,
      company: job.company,
      title: job.title,
      applyUrl: job.apply_url,
      status: review ? "needs_attention" : "prepared",
      reason: review
        ? `${verdict.note} Waiting for your approval. Employer submission stays off.`
        : `${verdict.note} Prepared from confirmed answers. ${guardRealApplication(job.apply_url).reason}`,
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
      user.applications.unshift(app);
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
  if (session.status === "submitted") {
    const count = user.appliedToday?.date === today() ? user.appliedToday.count + 1 : 1;
    user.appliedToday = { date: today(), count };
  }
  await saveUser(user);
  return user;
}
