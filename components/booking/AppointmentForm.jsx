"use client";

import { useState } from "react";
import Link from "next/link";
import { days, SLOT_LIST } from "./useAppointments";
import s from "./booking.module.css";

export default function AppointmentForm({
  psychologistId,
  taken = [],
  defaultName = "",
  onDone,
}) {
  const availableDays = days();
  const [form, setForm] = useState({
    client: defaultName,
    psychologistId,
    date: availableDays[0].iso,
    time: "",
    type: "Video",
    notes: "",
    payment: "pay-at-session",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key) => (event) => {
    setSuccess("");
    setForm({ ...form, [key]: event.target.value });
  };
  const isTaken = (time) =>
    taken.some((appointment) =>
      appointment.date === form.date &&
      appointment.time === time &&
      !["declined", "cancelled"].includes(appointment.status)
    );

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || "Could not request this appointment.");
        return;
      }
      setForm({ ...form, time: "", notes: "" });
      setSuccess(`Your request was sent to ${result.psychologistName}. You can track it from My appointments.`);
      onDone?.(result);
    } catch {
      setError("Could not send your request. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className={s.form}>
      <label className={s.field}>Client name<input value={form.client} onChange={set("client")} required /></label>
      <div className={s.field}>
        <span>Date</span>
        <div className={s.days}>
          {availableDays.map((day) => (
            <button type="button" key={day.iso} className={s.slot} aria-pressed={form.date === day.iso}
              onClick={() => setForm({ ...form, date: day.iso, time: "" })}>{day.label}</button>
          ))}
        </div>
      </div>
      <div className={s.field}>
        <span>Time</span>
        <div className={s.slots}>
          {SLOT_LIST.map((time) => (
            <button type="button" key={time} disabled={isTaken(time)} className={s.slot}
              aria-pressed={form.time === time} onClick={() => setForm({ ...form, time })}>{time}</button>
          ))}
        </div>
      </div>
      <label className={s.field}>Session type
        <select value={form.type} onChange={set("type")}><option>Video</option><option>Instant video</option></select>
      </label>
      <label className={s.field}>Focus of the session (optional)
        <textarea rows={3} value={form.notes} onChange={set("notes")} />
      </label>
      <label className={s.field}>Payment preference
        <select value={form.payment} onChange={set("payment")}>
          <option value="pay-at-session">Pay at session</option>
          <option value="card">Card, collected later</option>
          <option value="easypaisa">Easypaisa, collected later</option>
          <option value="bank">Bank transfer, collected later</option>
        </select>
      </label>
      {error && <p className={s.error} role="alert">{error}</p>}
      {success && <p className={s.success} role="status">{success} <Link href="/dashboard/appointments">View appointments</Link></p>}
      <button className={s.primary} disabled={busy || !form.time}>
        {busy ? "Saving..." : "Request appointment"}
      </button>
    </form>
  );
}
