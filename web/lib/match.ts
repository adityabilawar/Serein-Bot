import type { JobRecord, Preferences, UserRecord } from "./types";

function tokens(value: string): string[] {
  return value
    .split(/[,;\n]/)
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);
}

function haystack(job: JobRecord): string {
  return `${job.title} ${job.company} ${(job.eligibility_notes || []).join(" ")}`.toLowerCase();
}

export function postingAge(job: JobRecord): string {
  if (job.date_label?.trim()) return job.date_label.trim();
  if (job.observed_at) return `Seen ${job.observed_at.slice(0, 10)}`;
  return "Posting age unknown";
}

export function resumeForRole(user: UserRecord, job: JobRecord): string {
  const rule = user.answers.resumeByRole?.trim();
  const families = (job.families || []).join(", ") || "general";
  if (rule) return `${user.resumeName || "Uploaded resume"} (${families}; rule: ${rule})`;
  return user.resumeName || "Uploaded resume";
}

export function eligibilityBlock(job: JobRecord, user: UserRecord): string | null {
  const text = haystack(job);
  const notes = (job.eligibility_notes || []).join(" ").toLowerCase();
  const combined = `${text} ${notes}`;
  const needsSponsor = user.answers.sponsorshipNow === "Yes" || user.answers.sponsorshipLater === "Yes";
  if (needsSponsor && /(no sponsorship|does not sponsor|without sponsorship|citizenship required|us citizen|u\.s\. citizen|must be a citizen)/i.test(combined)) {
    return "Skipped: the listing indicates sponsorship or citizenship limits that conflict with your answers.";
  }
  if (user.answers.clearanceWilling === "No" && /clearance/.test(combined)) {
    return "Skipped: the listing mentions a clearance and you are not willing to get one.";
  }
  const grad = user.answers.graduationDate || "";
  const year = grad.match(/20\d{2}/)?.[0];
  if (year && job.level === "internship") {
    const mentioned: string[] = combined.match(/20\d{2}/g) || [];
    if (mentioned.length && !mentioned.includes(year) && /graduat|class of|rising/.test(combined)) {
      return `Skipped: graduation window does not match ${year}.`;
    }
  }
  if (user.preferences.levels.length && job.level && !user.preferences.levels.includes(job.level as Preferences["levels"][number])) {
    return "Skipped: internship and new-grad choice does not match this listing.";
  }
  return null;
}

export function classifyJob(
  job: JobRecord,
  user: UserRecord,
  companyCounts: Record<string, number>,
): { keep: boolean; note: string; needsAttention: boolean; duplicate?: boolean } {
  const prefs = user.preferences;
  const title = `${job.title} ${job.company}`.toLowerCase();
  const location = (job.location || "").toLowerCase();

  const already = user.applications.some(
    (app) => app.jobId === job.id || (app.applyUrl && app.applyUrl === job.apply_url && app.status !== "skipped"),
  );
  if (already || user.seenJobIds.includes(job.id)) {
    const prior = user.applications.some((app) => app.jobId === job.id || app.applyUrl === job.apply_url);
    if (prior) return { keep: false, note: "Already applied or already queued.", needsAttention: false, duplicate: true };
  }

  const skipCompanies = tokens(user.answers.alwaysSkip || "");
  if (skipCompanies.some((name) => title.includes(name) || job.company.toLowerCase().includes(name))) {
    return { keep: false, note: "On your always-skip list.", needsAttention: false };
  }
  const exclusions = tokens(prefs.roleExclusions || "");
  if (exclusions.some((word) => title.includes(word))) {
    return { keep: false, note: "Matches a role exclusion.", needsAttention: false };
  }
  const skipLocations = [...tokens(prefs.skipLocations), ...tokens(user.answers.locationsSkip || "")];
  if (skipLocations.some((place) => location.includes(place))) {
    return { keep: false, note: "Location is on your skip list.", needsAttention: false };
  }
  if (prefs.location.trim() && !location.includes(prefs.location.trim().toLowerCase()) && !location.includes("remote")) {
    return { keep: false, note: "Outside the location filter.", needsAttention: false };
  }

  const blocked = eligibilityBlock(job, user);
  if (blocked) return { keep: false, note: blocked, needsAttention: false };

  const companyKey = job.company.trim().toLowerCase();
  const cap = prefs.perCompanyCap || 2;
  if ((companyCounts[companyKey] || 0) >= cap) {
    return { keep: false, note: `Per-company cap of ${cap} reached for ${job.company}.`, needsAttention: false };
  }

  if (prefs.includePm && /product manager|product management|\bpm\b/.test(title)) {
    return {
      keep: true,
      note: "Fit: product-management wording. The job source has no PM family, so this uses the title.",
      needsAttention: false,
    };
  }
  if (
    prefs.families.length &&
    job.families?.length &&
    !job.families.some((family) => prefs.families.includes(family as Preferences["families"][number]))
  ) {
    if (!(prefs.includePm && /product/.test(title))) {
      return { keep: false, note: "Role family is outside your selection.", needsAttention: false };
    }
  }

  const tiers = tokens(prefs.companyTiers);
  if (prefs.mode === "filter" && tiers.length) {
    const company = job.company.toLowerCase();
    const hit = tiers.some((entry) => company.includes(entry.replace(/^tier\s*\d+\s*:?\s*/, "")));
    if (!hit) return { keep: true, note: "Company is outside the named tiers. Held for review.", needsAttention: true };
  }
  if (prefs.minPay.trim()) {
    return {
      keep: true,
      note: "Pay is not part of this job source, so the pay filter cannot be confirmed.",
      needsAttention: true,
    };
  }
  if (job.eligibility_notes?.length) {
    return { keep: true, note: `Source notes need a look: ${job.eligibility_notes.join("; ")}`, needsAttention: true };
  }
  const familyLabel = (job.families || []).join(", ") || "role";
  return {
    keep: true,
    note: `Fit: ${job.level || "role"} in ${familyLabel}, location ${job.location || "unspecified"}.`,
    needsAttention: false,
  };
}
