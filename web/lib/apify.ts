import type { JobRecord, Preferences } from "./types";

export const APIFY_ACTOR = "balladic_calibrachoa~tech-internship-new-grad-jobs-api";

export type ApifyInput = {
  families: string[];
  levels: string[];
  country: "US" | "CA" | "all";
  query: string;
  location: string;
  maxResults: number;
  excludeJobIds: string[];
};

export function buildApifyInput(prefs: Preferences, seen: string[]): ApifyInput {
  const families = prefs.families.length ? [...prefs.families] : ["swe", "ai", "fde", "quant"];
  return {
    families,
    levels: prefs.levels.length ? [...prefs.levels] : ["internship", "new_grad"],
    country: prefs.country,
    query: prefs.includePm ? "product" : "",
    location: prefs.location.trim(),
    maxResults: 40,
    excludeJobIds: seen.slice(0, 10000),
  };
}

export async function fetchJobs(input: ApifyInput): Promise<{ jobs: JobRecord[]; error?: string; missingToken?: boolean }> {
  const token = process.env.APIFY_TOKEN?.trim();
  if (!token) {
    return {
      jobs: [],
      missingToken: true,
      error: "APIFY_TOKEN is not set. Live job results are not shown until the token is available.",
    };
  }
  const url =
    `https://api.apify.com/v2/acts/${APIFY_ACTOR}/run-sync-get-dataset-items?format=json&clean=true&maxTotalChargeUsd=0.10`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    const body = await response.text();
    return { jobs: [], error: `Apify request failed (${response.status}): ${body.slice(0, 300)}` };
  }
  const data = (await response.json()) as JobRecord[];
  if (!Array.isArray(data)) return { jobs: [], error: "Apify returned an unexpected payload." };
  return { jobs: data };
}
