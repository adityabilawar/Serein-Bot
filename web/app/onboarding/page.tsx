"use client";

import { useMemo, useState } from "react";
import { Shell, useMe } from "@/components/Gate";
import { ONBOARDING } from "@/lib/onboarding";

export default function OnboardingPage() {
  const { data, reload } = useMe();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const loaded = data?.user;

  const merged = useMemo(() => ({ ...(loaded?.answers || {}), ...answers }), [loaded, answers]);

  if (loaded && !loaded.subscribed) {
    if (typeof window !== "undefined") window.location.href = "/subscribe";
  }

  async function upload(form: HTMLFormElement) {
    setError("");
    const body = new FormData(form);
    const response = await fetch("/api/onboarding", { method: "POST", body });
    const json = await response.json();
    if (!response.ok) {
      setError(json.error || "Upload failed.");
      return;
    }
    setAnswers(json.answers || {});
    setMessage("Filled what the resume and LinkedIn provided. Confirm each answer.");
    setStep(1);
    await reload();
  }

  async function save(complete: boolean) {
    const response = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers: merged, complete }),
    });
    const json = await response.json();
    if (!response.ok) {
      setError(json.error || "Could not save.");
      return;
    }
    if (complete) window.location.href = "/preferences";
  }

  const section = ONBOARDING[step - 1];
  const progress = step === 0 ? 8 : Math.round((step / ONBOARDING.length) * 100);

  return (
    <Shell title="Onboarding">
      <section className="card stack">
        <div className="steps-progress">
          <span>{step === 0 ? "Profile" : `Step ${step} of ${ONBOARDING.length}`}</span>
          <div className="progress-track" aria-hidden="true"><i style={{ width: `${progress}%` }} /></div>
        </div>
        {step === 0 && (
          <>
            <div className="page-head">
              <p className="kicker">Onboarding</p>
              <h1>Resume and LinkedIn</h1>
              <p className="lead">Upload a resume and add a LinkedIn URL or export. The next questions ask only for what those do not already answer, and you confirm every field.</p>
            </div>
            <form
              className="stack"
              onSubmit={(event) => {
                event.preventDefault();
                upload(event.currentTarget);
              }}
            >
              <label>Resume
                <input name="resume" type="file" accept=".pdf,.txt,.md,.doc,.docx,.json" />
              </label>
              <label>LinkedIn URL
                <input name="linkedinUrl" value={linkedinUrl} onChange={(event) => setLinkedinUrl(event.target.value)} placeholder="https://www.linkedin.com/in/..." />
              </label>
              <label>LinkedIn export, if you have one
                <input name="linkedinExport" type="file" accept=".json,.txt,.csv,.zip" />
              </label>
              <button className="btn wide" type="submit">Continue</button>
            </form>
          </>
        )}
        {section && (
          <>
            <div className="page-head">
              <p className="kicker">Confirm answers</p>
              <h1>{section.title}</h1>
              <p className="lead">{section.blurb}</p>
            </div>
            <div className="grid2">
              {section.fields.map((field) => (
                <label key={field.id}>
                  {field.label}
                  {field.kind === "select" ? (
                    <select
                      value={merged[field.id] || ""}
                      onChange={(event) => setAnswers((current) => ({ ...current, [field.id]: event.target.value }))}
                    >
                      <option value="">Select</option>
                      {(field.options || []).map((option) => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                  ) : field.kind === "textarea" ? (
                    <textarea
                      value={merged[field.id] || ""}
                      onChange={(event) => setAnswers((current) => ({ ...current, [field.id]: event.target.value }))}
                    />
                  ) : (
                    <input
                      value={merged[field.id] || ""}
                      onChange={(event) => setAnswers((current) => ({ ...current, [field.id]: event.target.value }))}
                    />
                  )}
                </label>
              ))}
            </div>
            <div className="actions">
              <button className="btn secondary" type="button" onClick={() => { save(false); setStep((value) => Math.max(0, value - 1)); }}>Back</button>
              {step < ONBOARDING.length ? (
                <button className="btn" type="button" onClick={() => { save(false); setStep((value) => value + 1); }}>Save and continue</button>
              ) : (
                <button className="btn" type="button" onClick={() => save(true)}>Confirm and continue</button>
              )}
            </div>
          </>
        )}
        {message && <p className="muted">{message}</p>}
        {error && <p className="error">{error}</p>}
      </section>
    </Shell>
  );
}
