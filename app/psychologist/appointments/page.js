"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ICalendar } from "../icons";

const TABS = [
  ["pending_payment", "Awaiting payment"],
  ["pending", "Needs attention"],
  ["confirmed", "Upcoming"],
  ["completed", "Completed"],
  ["declined", "Declined"],
];

export default function PsychologistAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [tab, setTab] = useState("pending");
  const [busy, setBusy] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const refreshInFlight = useRef(false);

  const load = useCallback(async () => {
    const response = await fetch("/api/appointments", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not load appointments.");
    setAppointments(result);
  }, []);

  const refresh = useCallback(async () => {
    if (refreshInFlight.current) return;
    refreshInFlight.current = true;
    setRefreshing(true);
    try {
      await load();
      setLoadError("");
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Could not load appointments.");
    } finally {
      refreshInFlight.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, [load]);

  useEffect(() => {
    const refreshOnFocus = () => {
      if (document.visibilityState === "visible") refresh();
    };
    refresh();
    window.addEventListener("focus", refreshOnFocus);
    return () => {
      window.removeEventListener("focus", refreshOnFocus);
    };
  }, [refresh]);

  async function update(id, status) {
    setBusy(`${id}-${status}`);
    setActionError("");
    try {
      const response = await fetch("/api/appointments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update this appointment.");
      await load();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not update this appointment.");
    } finally {
      setBusy("");
    }
  }

  const visible = appointments.filter((appointment) =>
    tab === "confirmed"
      ? ["confirmed", "scheduled"].includes(appointment.status)
      : appointment.status === tab
  );
  const counts = Object.fromEntries(TABS.map(([status]) => [
    status,
    appointments.filter((appointment) =>
      status === "confirmed"
        ? ["confirmed", "scheduled"].includes(appointment.status)
        : appointment.status === status
    ).length,
  ]));

  return (
    <>
      <header className="p-top">
        <div><h1>Appointments</h1><p>Review requests and manage your consultation schedule.</p></div>
        <button className="p-btn" type="button" onClick={refresh} disabled={refreshing}>
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </header>

      {loadError && <p className="pa-error" role="alert">{loadError} Use Refresh to try again.</p>}
      {actionError && <p className="pa-error" role="alert">{actionError}</p>}

      <section className="p-kpis pa-summary">
        {TABS.map(([status, label]) => (
          <button key={status} type="button" className={`p-kpi pa-tab ${tab === status ? "pa-active" : ""}`} onClick={() => setTab(status)}>
            <span>{label}</span><strong>{counts[status]}</strong>
          </button>
        ))}
      </section>

      {loading ? (
        <section className="p-panel pa-empty"><p>Loading appointments…</p></section>
      ) : loadError && appointments.length === 0 ? (
        <section className="p-panel pa-empty">
          <h2>Could not load appointments</h2>
          <p>Please check your connection and use Refresh to try again.</p>
        </section>
      ) : visible.length === 0 ? (
        <section className="p-panel pa-empty">
          <div className="pa-empty-icon"><ICalendar size={26} /></div>
          <h2>No appointments here</h2>
          <p>Appointments matching this view will appear here.</p>
        </section>
      ) : (
        <section className="pa-list">
          {visible.map((appointment) => (
            <article className="p-panel pa-card" key={appointment.id}>
              <div className="pa-person">
                <span className="pa-avatar">{initials(appointment.client)}</span>
                <div><small>{appointment.status.replace("_", " ")}</small><h2>{appointment.client}</h2><p>{appointment.type} consultation · Recording {appointment.recordingConsent ? "permitted" : "not permitted"}</p></div>
              </div>
              <div className="pa-time"><small>When</small><strong>{appointment.date}</strong><span>{appointment.time} PKT</span></div>
              <div className="pa-actions">
                {appointment.status === "pending" && (
                  <>
                    <button className="p-btn" disabled={busy === `${appointment.id}-declined`} onClick={() => update(appointment.id, "declined")}>Decline</button>
                    <button className="p-btn solid" disabled={busy === `${appointment.id}-confirmed`} onClick={() => update(appointment.id, "confirmed")}>Accept</button>
                  </>
                )}
                {["confirmed", "scheduled"].includes(appointment.status) && (
                  <button className="p-btn" disabled={busy === `${appointment.id}-completed`} onClick={() => update(appointment.id, "completed")}>Mark complete</button>
                )}
              </div>
            </article>
          ))}
        </section>
      )}
    </>
  );
}

function initials(name) {
  return name.split(" ").filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
}
