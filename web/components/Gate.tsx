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

export function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="shell">
      <div className="top">
        <div className="brand">Tech Job Apply <span>{title}</span></div>
        <div className="row">
          <a href="/dashboard">Dashboard</a>
          <a href="/account">Account</a>
          <form action="/api/auth/logout" method="post">
            <button className="btn secondary" type="submit">Sign out</button>
          </form>
        </div>
      </div>
      {children}
    </main>
  );
}
