"use client";

import { useState } from "react";
import s from "./psych.module.css";

const DAYS = [[1, "Monday"], [2, "Tuesday"], [3, "Wednesday"], [4, "Thursday"], [5, "Friday"], [6, "Saturday"], [0, "Sunday"]];
const toTime = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
const toMin = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

function Availability({ initial, sessionMinutes }) {
  const [days, setDays] = useState(() =>
    Object.fromEntries(DAYS.map(([weekday]) => {
      const hours = initial.find((entry) => entry.weekday === weekday);
      return [weekday, hours ? [toTime(hours.startMinute), toTime(hours.endMinute)] : null];
    }))
  );
  const [copyWeekdays, setCopyWeekdays] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  function updateDay(weekday, hours) {
    setDays((current) => {
      const next = { ...current, [weekday]: hours };
      if (weekday === 1 && copyWeekdays) {
        for (const copiedWeekday of [2, 3, 4, 5]) {
          next[copiedWeekday] = hours ? [...hours] : null;
        }
      }
      return next;
    });
    setMessage("You have unsaved changes.");
  }

  function toggleCopyWeekdays(enabled) {
    setCopyWeekdays(enabled);
    if (enabled) {
      setDays((current) => ({
        ...current,
        2: current[1] ? [...current[1]] : null,
        3: current[1] ? [...current[1]] : null,
        4: current[1] ? [...current[1]] : null,
        5: current[1] ? [...current[1]] : null,
      }));
      setMessage("You have unsaved changes.");
    }
  }

  async function save() {
    const availability = Object.entries(days).flatMap(([weekday, hours]) =>
      hours ? [{
        weekday: Number(weekday),
        startMinute: toMin(hours[0]),
        endMinute: toMin(hours[1]),
      }] : []
    );
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/booking/availability", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ availability }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "We couldn't save your availability.");
      setMessage("Availability saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={s.panel}>
      <h2>When can clients book you?</h2>
      <p>Times are in Pakistan time. Each range must be at least {sessionMinutes} minutes so a full session can be booked.</p>
      {DAYS.map(([weekday, name]) => (
        <div key={weekday} className={s.day}>
          <label>
            <input
              type="checkbox"
              checked={!!days[weekday]}
              disabled={copyWeekdays && [2, 3, 4, 5].includes(weekday)}
              onChange={(event) => updateDay(weekday, event.target.checked ? ["09:00", "17:00"] : null)}
            />
            {name}
          </label>
          {days[weekday] ? (
            <div className={s.range}>
              {[0, 1].map((side) => (
                <label key={side}>
                  <span>{side ? "To" : "From"}</span>
                  <input
                    type="time"
                    aria-label={`${name} ${side ? "end" : "start"}`}
                    value={days[weekday][side]}
                    disabled={copyWeekdays && [2, 3, 4, 5].includes(weekday)}
                    onChange={(event) => updateDay(
                      weekday,
                      days[weekday].map((value, index) => index === side ? event.target.value : value)
                    )}
                  />
                </label>
              ))}
            </div>
          ) : <span>Unavailable</span>}
        </div>
      ))}
      <label className={s.copyHours}>
        <input
          type="checkbox"
          checked={copyWeekdays}
          onChange={(event) => toggleCopyWeekdays(event.target.checked)}
        />
        Copy Monday to Tuesday–Friday
      </label>
      <div className={s.actions}>
        <button type="button" className={s.btn} disabled={busy} onClick={save}>
          {busy ? "Saving…" : "Save availability"}
        </button>
        <span role="status">{message}</span>
      </div>
    </section>
  );
}

export default function ProfileEditor({ children, hours = [], sessionMinutes = 50, initialTab = "profile" }) {
  const [tab, setTab] = useState(initialTab === "availability" ? "availability" : "profile");
  const hasProfile = children !== null && children !== undefined;

  return (
    <div className={s.editor}>
      {hasProfile ? (
        <>
          <div className={s.tabs} role="tablist" aria-label="Profile settings">
            {[["profile", "Profile details"], ["availability", "Availability"]].map(([id, label]) => (
              <button
                key={id}
                id={`${id}-tab`}
                type="button"
                role="tab"
                aria-selected={tab === id}
                aria-controls={`${id}-panel`}
                onClick={() => setTab(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <div id="profile-panel" role="tabpanel" aria-labelledby="profile-tab" hidden={tab !== "profile"}>{children}</div>
          <div id="availability-panel" role="tabpanel" aria-labelledby="availability-tab" hidden={tab !== "availability"}>
            <Availability initial={hours} sessionMinutes={sessionMinutes} />
          </div>
        </>
      ) : (
        <>
          <h1>Weekly availability</h1>
          <Availability initial={hours} sessionMinutes={sessionMinutes} />
        </>
      )}
    </div>
  );
}
