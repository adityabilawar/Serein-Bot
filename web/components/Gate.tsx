"use client";

import { useEffect, useState } from "react";

export function useMe() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  async function reload() {
    const response = await fetch("/api/me");
    if (response.status === 401) {
      window.location.href = "/";
      return;
    }
    const json = await response.json();
    setData(json);
  }
  useEffect(() => {
    reload().catch(() => setError("Could not load your account."));
  }, []);
  return { data, error, reload };
}

export function Brand({ title }: { title?: string }) {
  return (
    <div className="brand">
      <span className="brand-mark" aria-hidden="true">TJ</span>
      <div>
        Tech Job Apply
        {title ? <span> · {title}</span> : null}
      </div>
    </div>
  );
}

export function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="shell">
      <header className="top">
        <Brand title={title} />
        <nav className="nav" aria-label="Account">
          <a href="/dashboard">Dashboard</a>
          <a href="/account">Account</a>
          <form action="/api/auth/logout" method="post">
            <button className="btn secondary" type="submit">Sign out</button>
          </form>
        </nav>
      </header>
      {children}
    </main>
  );
}
