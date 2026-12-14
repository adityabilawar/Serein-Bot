"use client";

import { FormEvent, useEffect, useState } from "react";
import { Shell, useMe } from "@/components/Gate";

export default function DashboardPage() {
  const { data, reload } = useMe();
  const [chat, setChat] = useState("");
  const [screen, setScreen] = useState<any>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [record, setRecord] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  const user = data?.user;
  const apps = user?.applications || [];
  const submitted = apps.filter((app: any) => app.status === "submitted" && app.confirmed);
  const attention = apps.filter((app: any) => app.status === "needs_attention");
  const progress = apps.filter((app: any) => app.status === "in_progress" || app.status === "prepared");
  const max = Math.max(1, submitted.length, attention.length, progress.length);

  async function loadScreen() {
    const response = await fetch("/api/apply/session");
    if (!response.ok) return;
    const json = await response.json();
    setScreen(json.session);
  }

  useEffect(() => {
    loadScreen();
  }, [data]);

  useEffect(() => {
    if (!user) return;
    if (!user.subscribed) window.location.href = "/subscribe";
    else if (!user.onboardingComplete) window.location.href = "/onboarding";
    else if (!user.preferencesComplete) window.location.href = "/preferences";
  }, [user]);

  async function sendChat(event: FormEvent) {
    event.preventDefault();
    if (!chat.trim()) return;
    await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: chat }),
    });
    setChat("");
    await reload();
  }

  async function practice() {
    setBusy(true);
    setNote("");
    const response = await fetch("/api/apply/practice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ submitIfAllowed: false }),
    });
    const json = await response.json();
    setBusy(false);
    if (!response.ok) setNote(json.error || "Practice run failed.");
    await reload();
    await loadScreen();
  }

  async function search() {
    setBusy(true);
    const response = await fetch("/api/jobs/search", { method: "POST" });
    const json = await response.json();
    setBusy(false);
    setNote(json.note || json.error || "");
    await reload();
  }

  async function act(action: string, applicationId?: string) {
    await fetch("/api/apply/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, applicationId }),
    });
    await reload();
    await loadScreen();
  }

  async function openRecord(id: string) {
    setOpenId(id);
    const response = await fetch(`/api/applications/${id}`);
    const json = await response.json();
    setRecord(json.application);
  }

  return (
    <Shell title="Dashboard">
      {!user ? <p>Loading…</p> : (
        <div className="stack">
          <div className="page-head">
            <p className="kicker">Dashboard</p>
            <h1>Applications</h1>
            <p className="lead">Scan what was submitted, what needs attention, and what is still in progress.</p>
          </div>
          {data.setup?.missing?.length > 0 && (
            <div className="notice">Setup still needs: {data.setup.missing.join("; ")}.</div>
          )}
          {!data.setup?.credentials?.apify && (
            <div className="notice">APIFY_TOKEN is not set. Live jobs are not shown, and results are not invented.</div>
          )}
          {user.lastSearchNote && <p className="muted">{user.lastSearchNote}</p>}
          {note && <p className="muted">{note}</p>}

          <section className="stats">
            <button className="stat submitted" onClick={() => submitted[0] && openRecord(submitted[0].id)}>
              <b>{submitted.length}</b>
              <span>Submitted</span>
            </button>
            <div className="stat attention"><b>{attention.length}</b><span>Needs attention</span></div>
            <div className="stat progress"><b>{progress.length}</b><span>In progress</span></div>
          </section>
          <div className="bars" aria-label="Application counts">
            <div className="bar-row">
              <span>Submitted · {submitted.length}</span>
              <div className="bar-track"><div className="bar" style={{ width: `${(submitted.length / max) * 100}%` }} /></div>
            </div>
            <div className="bar-row">
              <span>Needs attention · {attention.length}</span>
              <div className="bar-track"><div className="bar attention" style={{ width: `${(attention.length / max) * 100}%` }} /></div>
            </div>
            <div className="bar-row">
              <span>In progress · {progress.length}</span>
              <div className="bar-track"><div className="bar progress" style={{ width: `${(progress.length / max) * 100}%` }} /></div>
            </div>
          </div>

          <div className="dash">
            <section className="card stack">
              <h2>Computer-use screen</h2>
              <p className="muted">Shows the background applier opening an application page, filling confirmed answers, and stopping when a login, captcha, or missing answer appears.</p>
              <div className="screen">
                {screen?.screenshot ? <img src={screen.screenshot} alt="Current application form" /> : <p className="screen-empty">No run yet.</p>}
              </div>
              <div className="steps">
                {(screen?.steps || []).map((step: any, index: number) => (
                  <div key={index}>{step.action}: {step.detail}</div>
                ))}
              </div>
              <div className="actions">
                <button className="btn" onClick={practice} disabled={busy}>{busy ? "Running…" : "Run a practice application"}</button>
                <button className="btn secondary" onClick={search} disabled={busy}>Find matching jobs</button>
                <button className="btn secondary" disabled={busy} onClick={async () => {
                  setBusy(true);
                  const response = await fetch("/api/apply/fixtures", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ approved: true }),
                  });
                  const json = await response.json();
                  setBusy(false);
                  setNote(json.note || json.error || "");
                  await reload();
                  await loadScreen();
                }}>Run saved fixture applications</button>
                <button className="btn secondary" onClick={() => act("pause", attention[0]?.id || progress[0]?.id)}>Pause this application</button>
                <button className="btn secondary" onClick={() => act("skip", attention[0]?.id || progress[0]?.id)}>Skip this application</button>
              </div>
            </section>

            <section className="card chat">
              <h2>Chat</h2>
              <div className="chat-log">
                {(user.chat || []).length === 0 && <p className="muted">Ask about jobs, pause applying, or see what needs attention.</p>}
                {(user.chat || []).map((item: any, index: number) => (
                  <div key={index} className={`bubble ${item.role === "user" ? "user" : ""}`}><strong>{item.role === "user" ? "You" : "Apply"}:</strong> {item.text}</div>
                ))}
              </div>
              <form onSubmit={sendChat}>
                <input value={chat} onChange={(event) => setChat(event.target.value)} placeholder="Ask about jobs, pause applying, or say what needs attention" />
                <button className="btn" type="submit">Send</button>
              </form>
            </section>
          </div>

          <section className="card stack">
            <h2>Needs attention</h2>
            {attention.length === 0 && <p className="muted">Nothing waiting.</p>}
            {attention.map((app: any) => (
              <article key={app.id} className="job">
                <strong>{app.company} — {app.title}</strong>
                <div className="meta">{app.fitReason || app.reason}</div>
                <div className="meta">Posted: {app.postingAge || "unknown"} · Resume: {app.resumeUsed || "default"}</div>
                <div className="answers">{Object.entries(app.answersSent || {}).map(([key, value]) => `${key}=${value || "missing"}`).join("; ")}</div>
                <div className="actions">
                  <button className="btn" onClick={() => act("approve", app.id)}>Approve</button>
                  <button className="btn secondary" onClick={() => act("skip", app.id)}>Skip</button>
                  <button className="btn secondary" onClick={() => openRecord(app.id)}>What will be sent</button>
                </div>
              </article>
            ))}
          </section>

          <section className="card stack">
            <h2>Submitted</h2>
            {submitted.length === 0 && <p className="muted">No confirmed submissions yet.</p>}
            <div className="submitted-list">
              {submitted.map((app: any) => (
                <button key={app.id} className="btn secondary" onClick={() => openRecord(app.id)}>
                  {app.company} — {app.title}
                </button>
              ))}
            </div>
            {openId && record && (
              <div className="record stack">
                <strong>Record for {record.company}</strong>
                <p className="muted">{record.reason}</p>
                <p className="muted">Resume: {record.resumeUsed}</p>
                <pre className="steps">{JSON.stringify(record.answersSent || {}, null, 2)}</pre>
                {record.screenshot && <img src={record.screenshot} alt="Application screenshot" />}
              </div>
            )}
          </section>

          <section className="card stack">
            <h2>Matching jobs</h2>
            {(user.jobs || []).length === 0 && <p className="muted">No live matches to show.</p>}
            <div className="jobs">
              {(user.jobs || []).map((job: any) => (
                <div key={job.id} className="job">
                  <strong>{job.company} — {job.title}</strong>
                  <div className="meta">{job.location} · {job.date_label || job.observed_at}</div>
                  <div className="meta">{job.matchNote}</div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </Shell>
  );
}
