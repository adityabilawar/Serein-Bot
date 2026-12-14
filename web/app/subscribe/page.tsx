"use client";

import { useEffect, useState } from "react";
import { Shell, useMe } from "@/components/Gate";

export default function SubscribePage() {
  const { data } = useMe();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("session_id");
    if (params.get("success") && sessionId) {
      fetch("/api/billing/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      })
        .then((response) => response.json())
        .then((json) => {
          if (json.next) window.location.href = json.next;
          else setError(json.error || "Could not confirm payment.");
        });
    }
  }, []);

  async function subscribe() {
    setBusy(true);
    setError("");
    const response = await fetch("/api/billing/subscribe", { method: "POST" });
    const json = await response.json();
    setBusy(false);
    if (json.url) {
      window.location.href = json.url;
      return;
    }
    if (json.next) {
      window.location.href = json.next;
      return;
    }
    setError(json.error || "Could not start checkout.");
  }

  const stripeReady = data?.setup?.credentials?.stripe;
  const local = data?.user?.localSetup;

  return (
    <Shell title="Subscription">
      <section className="card stack panel">
        <div className="page-head">
          <p className="kicker">Subscription</p>
          <h1>One plan, billed monthly</h1>
          <div className="price"><strong>$20</strong><span className="muted">per month</span></div>
          <p className="lead">Renews each month until you cancel from Account. No weekly plan and no credits.</p>
        </div>
        {!stripeReady && (
          <div className="notice">
            STRIPE_SECRET_KEY is not set. Checkout cannot charge a card.
            {local ? " Local setup can continue without a payment so the rest of the product can be reviewed." : ""}
          </div>
        )}
        <button className="btn wide" onClick={subscribe} disabled={busy || !data}>
          {busy ? "Working…" : stripeReady ? "Subscribe for $20/month" : local ? "Continue local setup without a charge" : "Stripe is not configured"}
        </button>
        {error && <p className="error">{error}</p>}
      </section>
    </Shell>
  );
}
