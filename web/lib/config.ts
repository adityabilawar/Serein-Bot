export type CredentialStatus = {
  auth0: boolean;
  supabase: boolean;
  stripe: boolean;
  apify: boolean;
  model: boolean;
  sessionSecret: boolean;
};

function present(name: string): boolean {
  const value = process.env[name];
  return Boolean(value && value.trim());
}

export function credentials(): CredentialStatus {
  return {
    auth0: present("AUTH0_DOMAIN") && present("AUTH0_CLIENT_ID") && present("AUTH0_CLIENT_SECRET"),
    supabase: present("SUPABASE_URL") && present("SUPABASE_SERVICE_ROLE_KEY"),
    stripe: present("STRIPE_SECRET_KEY"),
    apify: present("APIFY_TOKEN"),
    model: present("XAI_API_KEY") || present("OPENAI_API_KEY"),
    sessionSecret: present("SESSION_SECRET") || present("AUTH0_SECRET"),
  };
}

export function missingCredentials(): string[] {
  const status = credentials();
  const missing: string[] = [];
  if (!status.auth0) missing.push("AUTH0_DOMAIN, AUTH0_CLIENT_ID, AUTH0_CLIENT_SECRET");
  if (!status.supabase) missing.push("SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY");
  if (!status.stripe) missing.push("STRIPE_SECRET_KEY");
  if (!status.apify) missing.push("APIFY_TOKEN");
  if (!status.sessionSecret) missing.push("SESSION_SECRET or AUTH0_SECRET");
  return missing;
}

export function appBaseUrl(): string {
  return process.env.APP_BASE_URL?.replace(/\/$/, "") || "http://localhost:3000";
}

export function realApplicationsAllowed(): boolean {
  return process.env.ALLOW_REAL_APPLICATIONS === "true";
}
