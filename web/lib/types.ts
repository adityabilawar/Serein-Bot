export type ApplyMode = "auto" | "approve" | "filter";

export type Preferences = {
  levels: Array<"internship" | "new_grad">;
  families: Array<"swe" | "ai" | "fde" | "quant">;
  includePm: boolean;
  country: "US" | "CA" | "all";
  mode: ApplyMode;
  location: string;
  skipLocations: string;
  minPay: string;
  companyTiers: string;
  paused: boolean;
  dailyCap: number;
  perCompanyCap: number;
  roleExclusions: string;
};

export type JobRecord = {
  id: string;
  company: string;
  title: string;
  location?: string;
  country_codes?: string[];
  families?: string[];
  level?: string;
  apply_url: string;
  status?: string;
  date_label?: string;
  observed_at?: string;
  sources?: unknown;
  source_license?: string;
  source_notice_url?: string;
  eligibility_notes?: string[];
  matchNote?: string;
};

export type ApplicationStatus = "in_progress" | "needs_attention" | "submitted" | "skipped" | "prepared";

export type ApplicationRecord = {
  id: string;
  userId: string;
  jobId: string;
  company: string;
  title: string;
  applyUrl: string;
  status: ApplicationStatus;
  reason: string;
  practice: boolean;
  createdAt: string;
  updatedAt: string;
  answersSent?: Record<string, string>;
  resumeUsed?: string;
  fitReason?: string;
  postingAge?: string;
  confirmed?: boolean;
  screenshot?: string;
};

export type ApplyStep = {
  at: string;
  action: string;
  detail: string;
};

export type ApplySession = {
  id: string;
  userId: string;
  jobLabel: string;
  applicationId?: string;
  status: ApplicationStatus;
  steps: ApplyStep[];
  screenshot?: string;
  practice: boolean;
  paused?: boolean;
  updatedAt: string;
};

export type UserRecord = {
  id: string;
  email: string;
  name: string;
  localSetup: boolean;
  subscribed: boolean;
  subscriptionSource: "stripe" | "local-setup" | "none";
  stripeCustomerId?: string;
  renewalDate?: string;
  subscriptionPaused?: boolean;
  onboardingComplete: boolean;
  preferencesComplete: boolean;
  answers: Record<string, string>;
  extracted: Record<string, string>;
  resumeName?: string;
  resumeText?: string;
  linkedinUrl?: string;
  preferences: Preferences;
  seenJobIds: string[];
  jobs: JobRecord[];
  applications: ApplicationRecord[];
  session?: ApplySession;
  chat: Array<{ role: "user" | "assistant"; text: string; at: string }>;
  lastSearchNote?: string;
  appliedToday?: { date: string; count: number };
};

export function defaultPreferences(): Preferences {
  return {
    levels: ["internship", "new_grad"],
    families: ["swe", "ai", "fde", "quant"],
    includePm: false,
    country: "US",
    mode: "approve",
    location: "",
    skipLocations: "",
    minPay: "",
    companyTiers: "",
    paused: false,
    dailyCap: 10,
    perCompanyCap: 2,
    roleExclusions: "",
  };
}
