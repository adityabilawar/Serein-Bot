import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { credentials } from "./config";
import { defaultPreferences, type UserRecord } from "./types";

const dataDir = path.join(process.cwd(), ".data");
const storePath = path.join(dataDir, "store.json");

type StoreShape = { users: Record<string, UserRecord> };

let memory: StoreShape | null = null;
let queue: Promise<unknown> = Promise.resolve();

function supabase(): SupabaseClient | null {
  if (!credentials().supabase) return null;
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function loadLocal(): Promise<StoreShape> {
  if (memory) return memory;
  try {
    const raw = await readFile(storePath, "utf8");
    memory = JSON.parse(raw) as StoreShape;
  } catch {
    memory = { users: {} };
  }
  return memory;
}

async function saveLocal(store: StoreShape) {
  memory = store;
  await mkdir(dataDir, { recursive: true });
  await writeFile(storePath, JSON.stringify(store, null, 2));
}

function emptyUser(id: string, email: string, name: string, localSetup: boolean): UserRecord {
  return {
    id,
    email,
    name,
    localSetup,
    subscribed: false,
    subscriptionSource: "none",
    onboardingComplete: false,
    preferencesComplete: false,
    answers: {},
    extracted: {},
    preferences: defaultPreferences(),
    seenJobIds: [],
    jobs: [],
    applications: [],
    chat: [],
  };
}

export function newUser(id: string, email: string, name: string, localSetup: boolean): UserRecord {
  return emptyUser(id, email, name, localSetup);
}

export async function getUser(id: string): Promise<UserRecord | null> {
  const client = supabase();
  if (client) {
    const { data, error } = await client.from("app_users").select("payload").eq("id", id).maybeSingle();
    if (error) throw new Error(`Supabase read failed: ${error.message}`);
    return (data?.payload as UserRecord) ?? null;
  }
  const store = await loadLocal();
  return store.users[id] ?? null;
}

export async function saveUser(user: UserRecord): Promise<void> {
  const run = async () => {
    const client = supabase();
    if (client) {
      const { error } = await client.from("app_users").upsert({
        id: user.id,
        email: user.email,
        payload: user,
        updated_at: new Date().toISOString(),
      });
      if (error) throw new Error(`Supabase write failed: ${error.message}`);
      return;
    }
    const store = await loadLocal();
    store.users[user.id] = user;
    await saveLocal(store);
  };
  const next = queue.then(run, run);
  queue = next.then(
    () => undefined,
    () => undefined,
  );
  await next;
}

export async function upsertUser(partial: {
  id: string;
  email: string;
  name: string;
  localSetup: boolean;
}): Promise<UserRecord> {
  const existing = await getUser(partial.id);
  if (existing) {
    existing.email = partial.email || existing.email;
    existing.name = partial.name || existing.name;
    await saveUser(existing);
    return existing;
  }
  const created = emptyUser(partial.id, partial.email, partial.name, partial.localSetup);
  await saveUser(created);
  return created;
}

export function storageMode(): "supabase" | "local" {
  return credentials().supabase ? "supabase" : "local";
}
