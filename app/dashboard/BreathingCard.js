"use client";
import { useEffect, useState } from "react";

const PHASES = ["Breathe in", "Hold", "Breathe out", "Hold"];

/** A calming box-breathing exercise (4-4-4-4). Pure UI, no data. */
export default function BreathingCard() {
  const [running, setRunning] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [running]);

  const phase = Math.floor(tick / 4) % 4;
  const grown = running && (phase === 0 || phase === 1);

  return (
    <section className="c-panel c-breath" aria-labelledby="breath-h">
      <h2 id="breath-h">Take a moment</h2>
      <p className="c-sub">Box breathing: four seconds in, hold, out, hold.</p>
      <div className="c-breath-stage">
        <div className={`c-breath-orb ${grown ? "grown" : ""}`} aria-hidden="true" />
        <div className="c-breath-text" aria-live="polite">
          <strong>{running ? PHASES[phase] : "Ready when you are"}</strong>
          {running && <span>{4 - (tick % 4)}</span>}
        </div>
      </div>
      <button className="c-btn" onClick={() => { setRunning((r) => !r); setTick(0); }}>
        {running ? "Stop" : "Begin"}
      </button>
    </section>
  );
}
