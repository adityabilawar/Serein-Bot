import { NextRequest, NextResponse } from "next/server";

const pages: Record<string, string> = {
  standard: `<!doctype html><html><body>
    <h1>Fixture application</h1>
    <form method="post" action="/fixtures/apply/standard/done">
      <label>Full legal name <input name="legalName" required></label>
      <label>Email <input name="email" required></label>
      <label>Phone <input name="phone" required></label>
      <label>School <input name="school" required></label>
      <label>Graduation date <input name="graduationDate"></label>
      <label>LinkedIn <input name="linkedin"></label>
      <label>How did you hear about us <input name="heardAbout"></label>
      <button type="submit">Submit application</button>
    </form>
  </body></html>`,
  login: `<!doctype html><html><body>
    <h1>Sign in to apply</h1>
    <form>
      <label>Email <input name="email" type="email"></label>
      <label>Password <input name="password" type="password"></label>
      <button type="submit">Sign in</button>
    </form>
  </body></html>`,
  captcha: `<!doctype html><html><body>
    <h1>Application</h1>
    <div data-captcha="true">Captcha: verify you are human</div>
    <form method="post" action="/fixtures/apply/standard/done">
      <label>Full legal name <input name="legalName" required></label>
      <button type="submit">Submit application</button>
    </form>
  </body></html>`,
  unknown: `<!doctype html><html><body>
    <h1>Application</h1>
    <form method="post" action="/fixtures/apply/standard/done">
      <label>Full legal name <input name="legalName" required></label>
      <label>Favorite childhood nickname <input name="childhoodNickname" required></label>
      <button type="submit">Submit application</button>
    </form>
  </body></html>`,
  noconfirm: `<!doctype html><html><body>
    <h1>Application</h1>
    <form method="post" action="/fixtures/apply/noconfirm/done">
      <label>Full legal name <input name="legalName" required></label>
      <label>Email <input name="email" required></label>
      <button type="submit">Submit application</button>
    </form>
  </body></html>`,
};

export async function GET(_request: NextRequest, context: { params: Promise<{ kind: string }> }) {
  const { kind } = await context.params;
  const html = pages[kind];
  if (!html) return new NextResponse("Unknown fixture", { status: 404 });
  return new NextResponse(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
