"use client";

import { useState } from "react";
import { Shell, useMe } from "@/components/Gate";

export default function AccountPage() {
  const { data, reload } = useMe();
  const [message, setMessage] = useState("");
  const user = data?.user;

  async function manage(action: string) {
    const response = await fetch("/api/billing/manage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const json = await response.json();
    if (json.url) {
      window.location.href = json.url;
      return;
    }
    if (json.next) {
      window.location.href = json.next;
      return;
    }
    setMessage(json.error || "Saved.");
    await reload();
  }

  return (
    <Shell title="Account">
      <section className="card stack">
        <h1>Billing</h1>
        <p>$20 per month.</p>
        <p className="muted">Status: {user?.subscribed ? "Active" : "Not subscribed"}{user?.subscriptionSource === "local-setup" ? " (local setup, no charge)" : ""}</p>
        <p className="muted">Renews: {user?.renewalDate || "Not set"}</p>
        <p className="muted">Applying paused: {user?.preferences?.paused || user?.subscriptionPaused ? "Yes" : "No"}</p>
        <div className="row">
          <button className="btn secondary" onClick={() => manage("pause")}>Pause between seasons</button>
          <button className="btn secondary" onClick={() => manage("resume")}>Resume applying</button>
          <button className="btn" onClick={() => manage("cancel")}>Cancel subscription</button>
        </div>
        {message && <p className="muted">{message}</p>}
      </section>
    </Shell>
  );
}
