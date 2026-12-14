export function extractFromText(text: string, linkedinUrl?: string): Record<string, string> {
  const extracted: Record<string, string> = {};
  const email = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  if (email) extracted.email = email[0];
  const phone = text.match(/(\+?\d[\d\s().-]{8,}\d)/);
  if (phone) extracted.phone = phone[0].trim();
  const linkedin = text.match(/https?:\/\/(www\.)?linkedin\.com\/[^\s)]+/i);
  if (linkedin) extracted.linkedin = linkedin[0];
  if (linkedinUrl) extracted.linkedin = linkedinUrl;
  const github = text.match(/https?:\/\/(www\.)?github\.com\/[^\s)]+/i);
  if (github) extracted.github = github[0];
  const site = text.match(/https?:\/\/(?!.*(linkedin|github)\.com)[^\s)]+/i);
  if (site) extracted.portfolio = site[0];
  const gpa = text.match(/\bGPA[:\s]*([0-4](?:\.\d{1,2})?)/i);
  if (gpa) extracted.gpa = gpa[1];
  const school = text.match(/([A-Z][A-Za-z.&' -]{2,60}(?:University|College|Institute))/);
  if (school) extracted.school = school[1].trim();
  const degree = text.match(/\b(B\.?S\.?|B\.?A\.?|M\.?S\.?|Bachelor[^\n,]{0,40}|Master[^\n,]{0,40})\b/i);
  if (degree) extracted.degree = degree[0].trim();
  const grad = text.match(/(?:Expected|Graduation|Graduating)[:\s]*([A-Za-z]+\s+\d{4}|\d{4}-\d{2}(?:-\d{2})?)/i);
  if (grad) extracted.graduationDate = grad[1];
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const nameLine = lines.find((line) => /^[A-Z][a-z]+(?:\s+[A-Z][a-z.'-]+){1,3}$/.test(line));
  if (nameLine) {
    extracted.name = nameLine;
    extracted.legalName = nameLine;
    extracted.preferredName = nameLine.split(" ")[0];
  }
  const skills = text.match(/(?:Skills|Technologies)[:\s]*([^\n]{8,180})/i);
  if (skills) extracted.skills = skills[1].trim();
  return extracted;
}

export function prefillAnswers(extracted: Record<string, string>, existing: Record<string, string>): Record<string, string> {
  const next = { ...existing };
  const map: Record<string, string> = {
    legalName: extracted.legalName || extracted.name || "",
    preferredName: extracted.preferredName || "",
    phone: extracted.phone || "",
    applicationEmail: extracted.email || "",
    portalEmail: extracted.email || "",
    linkedin: extracted.linkedin || "",
    github: extracted.github || "",
    portfolio: extracted.portfolio || "",
    school: extracted.school || "",
    degree: extracted.degree || "",
    gpa: extracted.gpa || "",
    graduationDate: extracted.graduationDate || "",
    skillsConfirm: extracted.skills || "",
    eSignatureName: extracted.legalName || extracted.name || "",
  };
  for (const [key, value] of Object.entries(map)) {
    if (value && !next[key]) next[key] = value;
  }
  return next;
}
