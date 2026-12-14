/**
 * Background applier adapted from Serein's computer-use loop.
 *
 * Serein (macOS 14+) drives a browser with observe, fill, click, and screenshot.
 * This worker keeps that step vocabulary and fills a local practice form only.
 * It never opens an employer site and never submits a real application.
 * Answers come only from confirmed onboarding facts.
 */

import { mkdir, writeFile, readFile } from "fs/promises";
import path from "path";
import { chromium } from "playwright-core";
import type { ApplySession, ApplyStep, UserRecord } from "./types";

const PRACTICE_ORIGIN = "http://127.0.0.1:3000";

function step(action: string, detail: string): ApplyStep {
  return { at: new Date().toISOString(), action, detail };
}

export function practiceAnswers(user: UserRecord): Record<string, string> {
  const a = user.answers;
  return {
    legalName: a.legalName || "",
    email: a.applicationEmail || "",
    phone: a.phone || "",
    school: a.school || "",
    graduationDate: a.graduationDate || "",
    linkedin: a.linkedin || user.linkedinUrl || "",
    workAuth: a.sponsorshipNow === "Yes" ? "Needs sponsorship" : a.sponsorshipNow === "No" ? "Does not need sponsorship now" : "",
    startDate: a.startDate || "",
    heardAbout: a.heardAbout || "",
    signature: a.eSignature === "Yes" ? a.eSignatureName || a.legalName || "" : "",
  };
}

export function assertPracticeTarget(url: string) {
  const parsed = new URL(url);
  const local = parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost";
  if (!local || !parsed.pathname.startsWith("/practice/")) {
    throw new Error("Refusing to open a non-practice application target.");
  }
}

export async function runPracticeApplication(
  user: UserRecord,
  label: string,
  options?: { submitIfAllowed?: boolean; applicationId?: string; forceSubmit?: boolean },
): Promise<ApplySession> {
  const session: ApplySession = {
    id: `practice-${Date.now()}`,
    userId: user.id,
    jobLabel: label,
    applicationId: options?.applicationId,
    status: "in_progress",
    steps: [step("observe", "Opening the local practice application. Employer sites are not opened.")],
    practice: true,
    updatedAt: new Date().toISOString(),
  };

  const target = `${PRACTICE_ORIGIN}/practice/apply`;
  assertPracticeTarget(target);

  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 760 } });
    await page.goto(target, { waitUntil: "domcontentloaded" });
    session.steps.push(step("observe", "Practice form loaded."));
    const answers = practiceAnswers(user);
    for (const [name, value] of Object.entries(answers)) {
      if (!value) {
        session.steps.push(step("needs_attention", `No confirmed answer for ${name}. Stopped guessing.`));
        continue;
      }
      await page.fill(`[name="${name}"]`, value);
      session.steps.push(step("fill", `Filled ${name} from confirmed onboarding answers.`));
    }
    const shotDir = path.join(process.cwd(), ".data", "screens");
    await mkdir(shotDir, { recursive: true });
    const shotPath = path.join(shotDir, `${user.id.replace(/[^a-zA-Z0-9_-]/g, "_")}.png`);
    await page.screenshot({ path: shotPath, fullPage: true });
    session.screenshot = (await readFile(shotPath)).toString("base64");

    const missing = Object.entries(answers)
      .filter(([, value]) => !value)
      .map(([name]) => name);
    const review = options?.forceSubmit
      ? false
      : !options?.submitIfAllowed ||
        user.preferences.mode !== "auto" ||
        user.answers.reviewFirst === "Review each application first";
    if (missing.length) {
      session.status = "needs_attention";
      session.steps.push(step("needs_attention", `Stopped before submit. Missing confirmed answers: ${missing.join(", ")}.`));
    } else if (review) {
      session.status = "needs_attention";
      session.steps.push(step("needs_attention", "Review mode: the practice form is filled and waiting for approval. Nothing was submitted."));
    } else {
      await Promise.all([
        page.waitForSelector("[data-practice-confirmed]", { timeout: 8000 }),
        page.click("button[type=submit]"),
      ]);
      const confirmed = await page.locator("[data-practice-confirmed]").count();
      if (confirmed > 0) {
        session.status = "submitted";
        session.steps.push(step("submit", "Practice form confirmed receipt. Counted as submitted only after that confirmation."));
      } else {
        session.status = "needs_attention";
        session.steps.push(step("needs_attention", "Submit was clicked, but confirmation was not seen."));
      }
      await page.screenshot({ path: shotPath, fullPage: true });
      session.screenshot = (await readFile(shotPath)).toString("base64");
    }
    await writeFile(path.join(shotDir, `${session.id}.json`), JSON.stringify({ steps: session.steps, status: session.status }));
  } finally {
    await browser.close();
  }
  session.updatedAt = new Date().toISOString();
  return session;
}

export function guardRealApplication(applyUrl: string): { allowed: false; reason: string } {
  void applyUrl;
  return {
    allowed: false,
    reason: "Real employer submission is disabled. Applications to employer sites are prepared and held, never sent.",
  };
}
