"use client";

import { useState } from "react";
import { Brand } from "@/components/Gate";

export function LoginScreen({
  auth0,
  missing,
  storage,
}: {
  auth0: boolean;
  missing: string[];
  storage: string;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function localContinue() {
    setBusy(true);
    setError("");
    const response = await fetch("/api/auth/local", { method: "POST" });
    const data = await response.json();
    setBusy(false);
    if (!response.ok) {
      setError(data.error || "Could not start local setup.");
      return;
    }
    window.location.href = data.next || "/subscribe";
  }

  return (
    <main className="shell">
      <header className="top">
        <Brand title="for CS students" />
      </header>
      <section className="card stack panel">
        <div className="page-head">
          <p className="kicker">Sign in</p>
          <h1>Start with one profile</h1>
          <p className="lead">Find internships and new-grad roles, then prepare applications from the answers you confirm.</p>
        </div>
        {missing.length > 0 && (
          <div className="notice">
            Setup is incomplete. Missing: {missing.join("; ")}. Data is stored in {storage === "supabase" ? "Supabase" : "a local file until Supabase is configured"}.
          </div>
        )}
        {auth0 ? (
          <a className="btn wide" href="/api/auth/login">
            Continue with Auth0
          </a>
        ) : (
          <div className="stack">
            <p className="muted">Auth0 is not configured, so production login is unavailable.</p>
            <button className="btn wide" onClick={localContinue} disabled={busy}>
              {busy ? "Starting…" : "Continue in local setup"}
            </button>
            <p className="muted">Local setup is for development. It is not an Auth0 login and does not charge a card.</p>
          </div>
        )}
        {error && <p className="error">{error}</p>}
      </section>
    </main>
  );
}
