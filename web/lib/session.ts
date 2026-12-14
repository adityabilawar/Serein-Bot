import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { cookies } from "next/headers";

const COOKIE = "tja_session";

async function secret(): Promise<string> {
  const fromEnv = process.env.SESSION_SECRET || process.env.AUTH0_SECRET;
  if (fromEnv && fromEnv.trim()) return fromEnv;
  const file = path.join(process.cwd(), ".data", "session-secret");
  try {
    return (await readFile(file, "utf8")).trim();
  } catch {
    const generated = randomBytes(32).toString("hex");
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, generated, { mode: 0o600 });
    return generated;
  }
}

function sign(payload: string, key: string): string {
  return createHmac("sha256", key).update(payload).digest("base64url");
}

export type Session = { userId: string; email: string; name: string };

export async function writeSession(session: Session) {
  const key = await secret();
  const payload = Buffer.from(JSON.stringify({ ...session, exp: Date.now() + 1000 * 60 * 60 * 24 * 14 })).toString("base64url");
  const token = `${payload}.${sign(payload, key)}`;
  const jar = await cookies();
  jar.set(COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", secure: false });
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function readSession(): Promise<Session | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const key = await secret();
  const expected = sign(payload, key);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Session & { exp: number };
    if (!data.userId || data.exp < Date.now()) return null;
    return { userId: data.userId, email: data.email, name: data.name };
  } catch {
    return null;
  }
}
