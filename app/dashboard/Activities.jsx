"use client";
import { useEffect, useRef, useState } from "react";
import s from "./dashboard.module.css";

const TOTAL = 120000;

function Breathing() {
  const [ms, setMs] = useState(0);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setMs((m) => Math.min(TOTAL, m + 100)), 100);
    return () => clearInterval(t);
  }, [running]);
  useEffect(() => { if (ms >= TOTAL) setRunning(false); }, [ms]);
  const done = ms >= TOTAL;
  const left = Math.ceil((TOTAL - ms) / 1000);
  const label = done ? "Well done" : !ms ? "Ready" : !running ? "Paused" : ["Breathe in", "Hold", "Breathe out", "Hold"][Math.floor(ms / 4000) % 4];
  return (
    <div className={s.center}>
      <div className={`${s.orb} ${ms && !done ? s.breathe : ""}`} style={{ animationPlayState: running ? "running" : "paused" }} />
      <p className={s.phase} role="status">{label}</p>
      <p className={s.timer}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</p>
      <button className={s.btn} onClick={() => { if (done) setMs(0); setRunning(!running); }}>
        {done ? "Start again" : running ? "Pause" : ms ? "Resume" : "Start"}
      </button>
      <small>Breathe gently. Stop if you feel dizzy or uncomfortable.</small>
    </div>
  );
}

const SENSES = ["5 things you can see", "4 things you can feel", "3 things you can hear", "2 things you can smell", "1 thing you can taste"];

function Grounding() {
  const [i, setI] = useState(0);
  return (
    <div className={s.center}>
      <p className={s.phase} role="status">{i < SENSES.length ? `Notice ${SENSES[i]}.` : "You’re here. Take one slow breath."}</p>
      <button className={s.btn} onClick={() => setI(i < SENSES.length ? i + 1 : 0)}>{i < SENSES.length ? "Next" : "Start again"}</button>
    </div>
  );
}

const Resources = () => (
  <div className={s.list}>
    <details><summary>Before a session</summary><p>Write down one thing you want to talk about and one thing you hope will change.</p></details>
    <details><summary>A two-minute check-in</summary><p>Name what you feel, where you notice it and what might help in the next hour.</p></details>
    <details><summary>Winding down</summary><p>Dim the lights, put your phone away and write tomorrow’s worries on paper.</p></details>
  </div>
);

function BreathingIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 8c2.5-3 5.5 3 8 0s5.5 3 8 0M4 13c2.5-3 5.5 3 8 0s5.5 3 8 0M4 18c2.5-3 5.5 3 8 0" />
    </svg>
  );
}

function GroundingIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="2" />
      <circle cx="12" cy="4.5" r="1.5" />
      <circle cx="18.5" cy="8" r="1.5" />
      <circle cx="18.5" cy="16" r="1.5" />
      <circle cx="12" cy="19.5" r="1.5" />
      <circle cx="5.5" cy="16" r="1.5" />
      <circle cx="5.5" cy="8" r="1.5" />
      <path d="m12 10 0-4m1.8 5 3.3-2m-3.3 4 3.3 2m-5.1-1 0 4m-1.8-5-3.3 2m3.3-4-3.3-2" />
    </svg>
  );
}

function ResourcesIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 4.5h12a1.5 1.5 0 0 1 1.5 1.5v13H7.5A1.5 1.5 0 0 1 6 17.5z" />
      <path d="M6 17.5A1.5 1.5 0 0 0 7.5 19H19M9.5 8h6M9.5 11h6M9.5 14h4" />
    </svg>
  );
}

const ACTIVITIES = [
  { title: "Take a mindful moment", hint: "2 minutes of box breathing", Icon: BreathingIcon, View: Breathing },
  { title: "Ground yourself", hint: "A 5-4-3-2-1 senses exercise", Icon: GroundingIcon, View: Grounding },
  { title: "Explore resources", hint: "Short exercises and prompts", Icon: ResourcesIcon, View: Resources },
];

export default function Activities() {
  const ref = useRef(null);
  const [open, setOpen] = useState(null);
  const show = (a) => { setOpen(a); ref.current.showModal(); };
  return (
    <section className={`${s.panel} ${s.wellness}`}>
      <h2>Wellness activities</h2>
      <div className={s.activities}>
        {ACTIVITIES.map((a) => (
          <button key={a.title} onClick={() => show(a)}>
            <span className={s.activityIcon}><a.Icon /></span>
            <strong>{a.title}</strong><span>{a.hint}</span>
          </button>
        ))}
      </div>
      <dialog ref={ref} className={s.modal} aria-labelledby="activity-title" onClose={() => setOpen(null)}>
        {open && (
          <>
            <header><h2 id="activity-title">{open.title}</h2><button onClick={() => ref.current.close()}>Close</button></header>
            <open.View />
          </>
        )}
      </dialog>
    </section>
  );
}
