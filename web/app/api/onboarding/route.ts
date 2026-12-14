import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { extractFromText, prefillAnswers } from "@/lib/extract";
import { isResponse, requireSubscribed } from "@/lib/guard";
import { ALL_FIELD_IDS } from "@/lib/onboarding";
import { saveUser } from "@/lib/store";

export async function POST(request: NextRequest) {
  const result = await requireSubscribed();
  if (isResponse(result)) return result;
  const user = result.user;
  const contentType = request.headers.get("content-type") || "";

  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const resume = form.get("resume");
    const linkedinUrl = String(form.get("linkedinUrl") || "").trim();
    const linkedinExport = form.get("linkedinExport");
    let text = "";
    if (resume instanceof File && resume.size > 0) {
      if (resume.size > 8_000_000) return NextResponse.json({ error: "Resume is too large." }, { status: 400 });
      const buf = Buffer.from(await resume.arrayBuffer());
      user.resumeName = resume.name;
      text = buf.toString("utf8").replace(/[^\x09\x0a\x0d\x20-\x7e]/g, " ");
      const dir = path.join(process.cwd(), ".data", "uploads");
      await mkdir(dir, { recursive: true });
      await writeFile(path.join(dir, `${user.id}-resume`), buf);
    }
    if (linkedinExport instanceof File && linkedinExport.size > 0) {
      const extra = Buffer.from(await linkedinExport.arrayBuffer()).toString("utf8");
      text += `\n${extra}`;
    }
    user.resumeText = text.slice(0, 20000);
    user.linkedinUrl = linkedinUrl || user.linkedinUrl;
    user.extracted = extractFromText(user.resumeText || "", linkedinUrl);
    user.answers = prefillAnswers(user.extracted, user.answers);
    await saveUser(user);
    return NextResponse.json({ ok: true, extracted: user.extracted, answers: user.answers, resumeName: user.resumeName });
  }

  const body = (await request.json()) as { answers?: Record<string, string>; complete?: boolean };
  const answers = { ...user.answers };
  for (const [key, value] of Object.entries(body.answers || {})) {
    if (ALL_FIELD_IDS.includes(key) && typeof value === "string") answers[key] = value.slice(0, 4000);
  }
  user.answers = answers;
  if (body.complete) user.onboardingComplete = true;
  await saveUser(user);
  return NextResponse.json({ ok: true, next: body.complete ? "/preferences" : undefined });
}
