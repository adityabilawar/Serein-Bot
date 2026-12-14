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
      <section className="card stack panel">
        <div className="page-head">
          <p className="kicker">Account</p>
          <h1>Billing</h1>
          <p className="lead">$20 per month. Pause applying between recruiting seasons, or cancel from here.</p>
        </div>
        <div className="billing">
          <div>
            <span>Status</span>
            <strong>{user?.subscribed ? "Active" : "Not subscribed"}{user?.subscriptionSource === "local-setup" ? " · local setup" : ""}</strong>
          </div>
          <div>
            <span>Renews</span>
            <strong>{user?.renewalDate || "Not set"}</strong>
          </div>
          <div>
            <span>Applying</span>
            <strong>{user?.preferences?.paused || user?.subscriptionPaused ? "Paused" : "On"}</strong>
          </div>
        </div>
        <div className="actions">
          <button className="btn secondary" onClick={() => manage("pause")}>Pause between seasons</button>
          <button className="btn secondary" onClick={() => manage("resume")}>Resume applying</button>
          <button className="btn" onClick={() => manage("cancel")}>Cancel subscription</button>
        </div>
        {message && <p className="muted">{message}</p>}
      </section>
    </Shell>
  );
}
