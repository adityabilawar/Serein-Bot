"use client";

import { useEffect, useState } from "react";
import { Shell, useMe } from "@/components/Gate";

const families = [
  ["swe", "Software engineering"],
  ["ai", "AI / ML"],
  ["fde", "Forward deployed engineering"],
  ["quant", "Quant"],
] as const;

export default function PreferencesPage() {
  const { data } = useMe();
  const [levels, setLevels] = useState<string[]>(["internship", "new_grad"]);
  const [picked, setPicked] = useState<string[]>(["swe", "ai", "fde", "quant"]);
  const [includePm, setIncludePm] = useState(true);
  const [country, setCountry] = useState("US");
  const [mode, setMode] = useState("approve");
  const [location, setLocation] = useState("");
  const [skipLocations, setSkipLocations] = useState("");
  const [minPay, setMinPay] = useState("");
  const [companyTiers, setCompanyTiers] = useState("");
  const [dailyCap, setDailyCap] = useState(10);
  const [perCompanyCap, setPerCompanyCap] = useState(2);
  const [roleExclusions, setRoleExclusions] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const prefs = data?.user?.preferences;
    if (!prefs) return;
    setLevels(prefs.levels || levels);
    setPicked(prefs.families || picked);
    setIncludePm(Boolean(prefs.includePm));
    setCountry(prefs.country || "US");
    setMode(prefs.mode || "approve");
    setLocation(prefs.location || "");
    setSkipLocations(prefs.skipLocations || "");
    setMinPay(prefs.minPay || "");
    setCompanyTiers(prefs.companyTiers || "");
    setDailyCap(prefs.dailyCap || 10);
    setPerCompanyCap(prefs.perCompanyCap || 2);
    setRoleExclusions(prefs.roleExclusions || "");
  }, [data]);

  function toggle(list: string[], value: string, setList: (next: string[]) => void) {
    setList(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  }

  async function save() {
    setBusy(true);
    setError("");
    const response = await fetch("/api/preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        levels,
        families: picked,
        includePm,
        country,
        mode,
        location,
        skipLocations,
        minPay,
        companyTiers,
        dailyCap,
        perCompanyCap,
        roleExclusions,
        complete: true,
      }),
    });
    const json = await response.json();
    setBusy(false);
    if (!response.ok) {
      setError(json.error || "Could not save preferences.");
      return;
    }
    window.location.href = "/dashboard";
  }

  return (
    <Shell title="Job preferences">
      <section className="card stack">
        <div className="page-head">
          <p className="kicker">Preferences</p>
          <h1>Which jobs to apply to</h1>
          <p className="lead">Internship and new-grad roles in software, quant, product, and related CS work.</p>
        </div>
        <div className="stack">
          <strong>Level</strong>
          <div className="pills">
            {["internship", "new_grad"].map((level) => (
              <button key={level} type="button" className={`pill ${levels.includes(level) ? "on" : ""}`} onClick={() => toggle(levels, level, setLevels)}>
                {level === "internship" ? "Internship" : "New grad"}
              </button>
            ))}
          </div>
        </div>
        <div className="stack">
          <strong>Roles</strong>
          <div className="pills">
            {families.map(([id, label]) => (
              <button key={id} type="button" className={`pill ${picked.includes(id) ? "on" : ""}`} onClick={() => toggle(picked, id, setPicked)}>
                {label}
              </button>
            ))}
            <button type="button" className={`pill ${includePm ? "on" : ""}`} onClick={() => setIncludePm(!includePm)}>
              Product management
            </button>
          </div>
        </div>
        <label>Country
          <select value={country} onChange={(event) => setCountry(event.target.value)}>
            <option value="US">United States</option>
            <option value="CA">Canada</option>
            <option value="all">All source locations</option>
          </select>
        </label>

        <h2>How applying should work</h2>
        <label className="choice">
          <input type="radio" name="mode" checked={mode === "auto"} onChange={() => setMode("auto")} />
          <span>Apply automatically to matching jobs as soon as they appear</span>
        </label>
        <label className="choice">
          <input type="radio" name="mode" checked={mode === "approve"} onChange={() => setMode("approve")} />
          <span>Apply only after I approve suggestions</span>
        </label>
        <label className="choice">
          <input type="radio" name="mode" checked={mode === "filter"} onChange={() => setMode("filter")} />
          <span>Filter first by location, pay, and company tier</span>
        </label>
        <div className="grid2">
          <label>Location filter<input value={location} onChange={(event) => setLocation(event.target.value)} /></label>
          <label>Locations to skip<input value={skipLocations} onChange={(event) => setSkipLocations(event.target.value)} /></label>
          <label>Minimum pay, when it can be confirmed<input value={minPay} onChange={(event) => setMinPay(event.target.value)} /></label>
          <label>Company tiers, names to prefer<textarea value={companyTiers} onChange={(event) => setCompanyTiers(event.target.value)} /></label>
          <label>Daily application cap<input type="number" value={dailyCap} onChange={(event) => setDailyCap(Number(event.target.value))} /></label>
          <label>Per-company cap<input type="number" value={perCompanyCap} onChange={(event) => setPerCompanyCap(Number(event.target.value))} /></label>
          <label>Role words to exclude<input value={roleExclusions} onChange={(event) => setRoleExclusions(event.target.value)} /></label>
        </div>
        <p className="muted">Pay is not in the job source. If you set a minimum, matching jobs are held for review instead of guessed.</p>
        <button className="btn wide" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save preferences"}</button>
        {error && <p className="error">{error}</p>}
      </section>
    </Shell>
  );
}
