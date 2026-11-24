"use client";
import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SPECIALIZATIONS, LANGUAGES } from "@/lib/options.mjs";
import { FEE_CAPS, SORTS } from "@/lib/search-options.mjs";
import { ISearch } from "../icons";

/** Updates the URL; the server page re-renders with the new results. Always resets to page 1. */
function useApply() {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();
  const apply = (changes) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(changes)) {
      const empty = v === "" || v == null || v === false || (Array.isArray(v) && !v.length);
      if (empty) next.delete(k); else next.set(k, Array.isArray(v) ? v.join(",") : String(v));
    }
    next.delete("page");
    const qs = next.toString();
    start(() => router.push(qs ? `${path}?${qs}` : path));
  };
  return { apply, pending };
}

export function SearchBar({ q: initialQ, spec: initialSpec }) {
  const { apply, pending } = useApply();
  const [q, setQ] = useState(initialQ);
  const [spec, setSpec] = useState(initialSpec);

  return (
    <form className="c-searchbar" role="search" onSubmit={(e) => { e.preventDefault(); apply({ q: q.trim(), spec }); }}>
      <label className="c-sb-field">
        <ISearch size={18} />
        <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={80}
          placeholder="Search by name or concern" aria-label="Search by name or concern" />
      </label>
      <select value={spec} onChange={(e) => setSpec(e.target.value)} aria-label="Specialization">
        <option value="">All specializations</option>
        {SPECIALIZATIONS.map((s) => <option key={s}>{s}</option>)}
      </select>
      <button className="c-btn solid" disabled={pending}>{pending ? "Searching…" : "Search"}</button>
    </form>
  );
}

export function Filters({ f }) {
  const { apply } = useApply();
  const toggleLang = (l) => apply({ lang: f.langs.includes(l) ? f.langs.filter((x) => x !== l) : [...f.langs, l] });
  const active = f.avail || f.exp || f.fee || f.langs.length;

  return (
    <aside className="c-filters" aria-label="Filters">
      <div className="c-filters-head">
        <h2>Filters</h2>
        {active ? <button className="c-link" onClick={() => apply({ avail: "", exp: "", fee: "", lang: "" })}>Reset</button> : null}
      </div>

      <div className="c-fgroup">
        <button role="switch" aria-checked={f.avail} className={`c-switch ${f.avail ? "on" : ""}`}
          onClick={() => apply({ avail: f.avail ? "" : "1" })}>
          <span>Available now</span><i />
        </button>
      </div>

      <div className="c-fgroup">
        <h3>Experience</h3>
        <div className="c-seg" role="radiogroup" aria-label="Experience">
          {[[0, "Any"], [5, "5+ yrs"], [10, "10+ yrs"]].map(([v, label]) => (
            <button key={v} role="radio" aria-checked={f.exp === v} className={f.exp === v ? "on" : ""}
              onClick={() => apply({ exp: v })}>{label}</button>
          ))}
        </div>
      </div>

      <div className="c-fgroup">
        <h3>Fee per session</h3>
        <select value={f.fee} onChange={(e) => apply({ fee: e.target.value })} aria-label="Maximum fee">
          <option value="0">Any fee</option>
          {FEE_CAPS.map((c) => <option key={c} value={c}>Up to PKR {c.toLocaleString("en-PK")}</option>)}
        </select>
      </div>

      <div className="c-fgroup">
        <h3>Languages</h3>
        {LANGUAGES.slice(0, 6).map((l) => (
          <label key={l} className="c-check">
            <input type="checkbox" checked={f.langs.includes(l)} onChange={() => toggleLang(l)} />
            <span>{l}</span>
          </label>
        ))}
      </div>
    </aside>
  );
}

export function SortSelect({ value }) {
  const { apply } = useApply();
  return (
    <label className="c-sort">Sort by
      <select value={value} onChange={(e) => apply({ sort: e.target.value === "recommended" ? "" : e.target.value })}>
        {Object.entries(SORTS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
      </select>
    </label>
  );
}
