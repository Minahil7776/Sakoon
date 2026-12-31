"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { LANGUAGES } from "@/lib/options.mjs";
import { FEE_CAPS } from "@/lib/search-options.mjs";
import s from "./sakoon.module.css";

const SEARCH = "/psychologists";

export default function SearchForm({ specializations = [] }) {
  const router = useRouter();
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);

  function submit(e) {
    e.preventDefault();
    const params = new URLSearchParams();
    for (const [key, value] of new FormData(e.currentTarget)) if (value.trim()) params.set(key, value.trim());
    setBusy(true);
    router.push(params.size ? `${SEARCH}?${params}` : SEARCH);
  }

  return (
    <motion.form className={`${s.search} ${s.still}`} action={SEARCH} onSubmit={submit} initial={{ opacity: 0, y: 60 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.4 }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}>
      <div className={s.searchRow}>
        <label>Psychologist name<input name="q" type="search" placeholder="Any name" /></label>
        <label>Specialization
          <select name="spec">
            <option value="">All specializations</option>
            {specializations.map((x) => <option key={x}>{x}</option>)}
          </select>
        </label>
        <button className={s.btn} disabled={busy}>{busy ? "Searching…" : "Search"}</button>
      </div>
      <button type="button" className={s.moreBtn} aria-expanded={more} onClick={() => setMore(!more)}>{more ? "Fewer filters" : "More filters"}</button>
      <AnimatePresence initial={false}>
        {more && (
          <motion.div className={s.moreWrap} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
            <div className={s.moreRow}>
              <label>Language
                <select name="lang"><option value="">Any language</option>{LANGUAGES.map((x) => <option key={x}>{x}</option>)}</select>
              </label>
              <label>Maximum fee
                <select name="fee"><option value="">Any fee</option>{FEE_CAPS.map((x) => <option key={x} value={x}>Rs {x.toLocaleString("en-PK")}</option>)}</select>
              </label>
              <label>Experience
                <select name="exp"><option value="">Any experience</option>{[5, 10].map((x) => <option key={x} value={x}>{x}+ years</option>)}</select>
              </label>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.form>
  );
}
