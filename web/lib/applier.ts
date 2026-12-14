/**
 * Background applier adapted from Serein's computer-use loop.
 *
 * Opens a job application URL, observes the page, fills fields only from
 * confirmed onboarding answers, and submits when the user's mode allows it.
 * Login walls, captchas, and unconfirmed required answers stop the run.
 * Submitted is recorded only after a confirmation is seen.
 *
 * Real employer hosts are not submitted unless ALLOW_REAL_APPLICATIONS=true.
 * Local practice and fixture pages can be submitted during verification.
 */

import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { chromium, type Page } from "playwright-core";
import { realApplicationsAllowed } from "./config";
import type { ApplySession, ApplyStep, UserRecord } from "./types";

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

function confirmedValues(user: UserRecord): Array<{ keys: string[]; value: string; answer: string }> {
  const a = user.answers;
  const rows: Array<{ keys: string[]; value: string; answer: string }> = [
    { keys: ["legal name", "full name", "legalname", "fullname", "name"], value: a.legalName || "", answer: "legalName" },
    { keys: ["preferred name", "preferredname"], value: a.preferredName || "", answer: "preferredName" },
    { keys: ["email", "e-mail"], value: a.applicationEmail || "", answer: "applicationEmail" },
    { keys: ["phone", "mobile", "telephone"], value: a.phone || "", answer: "phone" },
    { keys: ["school", "university", "college"], value: a.school || "", answer: "school" },
    { keys: ["graduation", "graduationdate", "graduation date", "grad date"], value: a.graduationDate || "", answer: "graduationDate" },
    { keys: ["linkedin"], value: a.linkedin || user.linkedinUrl || "", answer: "linkedin" },
    { keys: ["github"], value: a.github || "", answer: "github" },
    { keys: ["gpa"], value: a.gpa || "", answer: "gpa" },
    { keys: ["city"], value: a.city || "", answer: "city" },
    { keys: ["address", "mailing"], value: a.mailingAddress || "", answer: "mailingAddress" },
    { keys: ["degree"], value: a.degree || "", answer: "degree" },
    { keys: ["major"], value: a.major || "", answer: "major" },
    {
      keys: ["work authorization", "workauth", "sponsorship", "authorized"],
      value: a.sponsorshipNow === "Yes" ? "Needs sponsorship" : a.sponsorshipNow === "No" ? "Does not need sponsorship now" : "",
      answer: "sponsorshipNow",
    },
    { keys: ["start date", "startdate", "available"], value: a.startDate || "", answer: "startDate" },
    { keys: ["hear about", "heardabout", "how did you hear"], value: a.heardAbout || "", answer: "heardAbout" },
    { keys: ["signature", "e-sign", "esign"], value: a.eSignature === "Yes" ? a.eSignatureName || a.legalName || "" : "", answer: "eSignatureName" },
    { keys: ["portfolio", "website", "personal site"], value: a.portfolio || "", answer: "portfolio" },
  ];
  return rows;
}

function matchAnswer(user: UserRecord, hint: string): { value: string; answer: string } | null {
  const text = hint.toLowerCase();
  let best: { value: string; answer: string; length: number } | null = null;
  for (const row of confirmedValues(user)) {
    for (const key of row.keys) {
      const hit = key.length <= 4 ? new RegExp(`(^|[^a-z])${key}([^a-z]|$)`).test(text) : text.includes(key);
      if (hit && (!best || key.length > best.length)) {
        best = { value: row.value, answer: row.answer, length: key.length };
      }
    }
  }
  return best ? { value: best.value, answer: best.answer } : null;
}

export function assertOpenableUrl(raw: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error("Application URL is not valid.");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Application URL must be http or https.");
  }
  const host = parsed.hostname.toLowerCase();
  if (host === "169.254.169.254" || host.endsWith(".internal")) {
    throw new Error("Application URL host is not allowed.");
  }
  return parsed;
}

export function isLocalTarget(url: URL): boolean {
  return url.hostname === "127.0.0.1" || url.hostname === "localhost";
}

export function canSubmitTarget(url: URL): boolean {
  if (isLocalTarget(url)) return true;
  return realApplicationsAllowed();
}

async function screenshot(page: Page, userId: string): Promise<string> {
  const shotDir = path.join(process.cwd(), ".data", "screens");
  await mkdir(shotDir, { recursive: true });
  const shotPath = path.join(shotDir, `${userId.replace(/[^a-zA-Z0-9_-]/g, "_")}.png`);
  await page.screenshot({ path: shotPath, fullPage: true });
  return (await readFile(shotPath)).toString("base64");
}

async function pageNeedsLogin(page: Page): Promise<boolean> {
  const password = await page.locator('input[type="password"]').count();
  if (password > 0) return true;
  const text = (await page.locator("body").innerText().catch(() => "")).toLowerCase();
  return /\b(sign in|log in|login required|create an account to apply)\b/.test(text) && password > 0;
}

async function pageNeedsCaptcha(page: Page): Promise<boolean> {
  const widgets = await page.locator("[data-captcha], .g-recaptcha, .h-captcha, iframe[src*='captcha'], iframe[src*='recaptcha']").count();
  if (widgets > 0) return true;
  const text = (await page.locator("body").innerText().catch(() => "")).toLowerCase();
  return text.includes("captcha") || text.includes("i'm not a robot") || text.includes("verify you are human");
}

async function confirmationSeen(page: Page): Promise<boolean> {
  if ((await page.locator("[data-practice-confirmed], [data-application-confirmed]").count()) > 0) return true;
  const text = (await page.locator("body").innerText().catch(() => "")).toLowerCase();
  return /application (received|submitted|confirmed)|thank you for applying|thanks for applying|we have received your application/.test(text);
}

type ObservedField = {
  index: number;
  hint: string;
  required: boolean;
  type: string;
  tag: string;
};

async function observeFields(page: Page): Promise<ObservedField[]> {
  return page.$$eval("input, textarea, select", (nodes) =>
    nodes.map((node, index) => {
      const el = node as HTMLInputElement;
      const label = el.labels?.[0]?.textContent || "";
      const hint = [el.name, el.id, el.getAttribute("aria-label"), el.getAttribute("placeholder"), label, el.type].filter(Boolean).join(" ");
      return {
        index,
        hint,
        required: Boolean(el.required || el.getAttribute("aria-required") === "true"),
        type: el.type || "",
        tag: el.tagName.toLowerCase(),
      };
    }),
  );
}

export async function runApplication(
  user: UserRecord,
  targetUrl: string,
  label: string,
  options?: { submitIfAllowed?: boolean; applicationId?: string; forceSubmit?: boolean; practice?: boolean },
): Promise<ApplySession> {
  const session: ApplySession = {
    id: `apply-${Date.now()}`,
    userId: user.id,
    jobLabel: label,
    applicationId: options?.applicationId,
    status: "in_progress",
    steps: [step("observe", `Opening application page ${targetUrl}`)],
    practice: Boolean(options?.practice),
    updatedAt: new Date().toISOString(),
  };

  let parsed: URL;
  try {
    parsed = assertOpenableUrl(targetUrl);
  } catch (error) {
    session.status = "needs_attention";
    session.steps.push(step("needs_attention", error instanceof Error ? error.message : "URL refused."));
    return session;
  }

  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });

  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 760 } });
    page.setDefaultTimeout(12000);
    await page.goto(parsed.toString(), { waitUntil: "domcontentloaded", timeout: 20000 });
    session.steps.push(step("observe", `Loaded ${page.url()}`));

    const applyLink = page.getByRole("link", { name: /apply/i }).first();
    const fieldCount = await page.locator("input, textarea, select").count();
    if (fieldCount === 0 && (await applyLink.count()) > 0) {
      await applyLink.click();
      await page.waitForLoadState("domcontentloaded");
      session.steps.push(step("observe", "Followed the Apply link to the form."));
    }

    if (await pageNeedsLogin(page)) {
      session.status = "needs_attention";
      session.steps.push(step("needs_attention", "This page needs a login. Stopped before filling."));
      session.screenshot = await screenshot(page, user.id);
      return session;
    }
    if (await pageNeedsCaptcha(page)) {
      session.status = "needs_attention";
      session.steps.push(step("needs_attention", "This page needs a captcha. Stopped before filling."));
      session.screenshot = await screenshot(page, user.id);
      return session;
    }

    const fields = await observeFields(page);
    const filled: Record<string, string> = {};
    const missing: string[] = [];
    const handles = page.locator("input, textarea, select");

    for (const field of fields) {
      if (["hidden", "submit", "button", "checkbox", "radio", "file", "password"].includes(field.type)) {
        if (field.type === "file" && field.required) {
          const resumePath = path.join(process.cwd(), ".data", "uploads", `${user.id}-resume`);
          try {
            await handles.nth(field.index).setInputFiles(resumePath);
            session.steps.push(step("fill", "Attached the uploaded resume."));
          } catch {
            missing.push("resume file");
            session.steps.push(step("needs_attention", "A resume upload is required and the saved file could not be attached."));
          }
        }
        continue;
      }
      const matched = matchAnswer(user, field.hint);
      if (!matched || !matched.value) {
        if (field.required || matched) {
          missing.push(matched?.answer || field.hint.trim().slice(0, 40) || "unmapped field");
          session.steps.push(step("needs_attention", `No confirmed answer for ${field.hint.trim().slice(0, 60)}.`));
        }
        continue;
      }
      const control = handles.nth(field.index);
      if (field.tag === "select") {
        const options = await control.locator("option").allTextContents();
        const choice = options.find((option) => option.toLowerCase().includes(matched.value.toLowerCase())) || options.find((option) => option.trim());
        if (choice) await control.selectOption({ label: choice });
      } else {
        await control.fill(matched.value);
      }
      filled[matched.answer] = matched.value;
      session.steps.push(step("fill", `Filled ${matched.answer} from confirmed onboarding answers.`));
    }

    session.screenshot = await screenshot(page, user.id);

    if (missing.length) {
      session.status = "needs_attention";
      session.steps.push(step("needs_attention", `Stopped before submit. Missing confirmed answers: ${missing.join(", ")}.`));
      return session;
    }

    const review = options?.forceSubmit
      ? false
      : !options?.submitIfAllowed ||
        user.preferences.mode !== "auto" ||
        user.answers.reviewFirst === "Review each application first";

    if (review) {
      session.status = "needs_attention";
      session.steps.push(step("needs_attention", "Review mode: the form is filled and waiting for approval. Nothing was submitted."));
      return session;
    }

    const current = new URL(page.url());
    if (!canSubmitTarget(current) || !canSubmitTarget(parsed)) {
      session.status = "needs_attention";
      session.steps.push(step("needs_attention", "Filled from confirmed answers. Submission to a real employer host is blocked until ALLOW_REAL_APPLICATIONS=true."));
      return session;
    }

    const submit = page.locator('button[type="submit"], input[type="submit"]').first();
    if ((await submit.count()) === 0) {
      session.status = "needs_attention";
      session.steps.push(step("needs_attention", "No submit control was found."));
      return session;
    }
    await submit.click();
    await page.waitForTimeout(700);
    if (await confirmationSeen(page)) {
      session.status = "submitted";
      session.steps.push(step("submit", "Confirmation was seen after submit. Counted as submitted."));
    } else {
      session.status = "needs_attention";
      session.steps.push(step("needs_attention", "Submit was clicked, but confirmation was not seen."));
    }
    session.screenshot = await screenshot(page, user.id);
    const shotDir = path.join(process.cwd(), ".data", "screens");
    await writeFile(path.join(shotDir, `${session.id}.json`), JSON.stringify({ steps: session.steps, status: session.status, filled }));
  } catch (error) {
    session.status = "needs_attention";
    session.steps.push(step("needs_attention", error instanceof Error ? error.message : "Application run failed."));
  } finally {
    await browser.close();
  }
  session.updatedAt = new Date().toISOString();
  return session;
}

export async function runPracticeApplication(
  user: UserRecord,
  label: string,
  options?: { submitIfAllowed?: boolean; applicationId?: string; forceSubmit?: boolean },
): Promise<ApplySession> {
  return runApplication(user, "http://127.0.0.1:3000/practice/apply", label, { ...options, practice: true });
}

export function guardRealApplication(applyUrl: string): { allowed: boolean; reason: string } {
  try {
    const parsed = assertOpenableUrl(applyUrl);
    if (canSubmitTarget(parsed)) return { allowed: true, reason: "Submission is allowed for this target when mode and confirmation rules pass." };
  } catch (error) {
    return { allowed: false, reason: error instanceof Error ? error.message : "URL refused." };
  }
  return {
    allowed: false,
    reason: "Submission to a real employer host stays blocked until ALLOW_REAL_APPLICATIONS=true.",
  };
}
