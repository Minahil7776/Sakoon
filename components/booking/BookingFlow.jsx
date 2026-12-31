"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import s from "./booking.module.css";

const GUEST_STEPS = ["Session", "Time", "Your details", "Terms & policies", "Payment"];
const CLIENT_STEPS = ["Session", "Time", "Terms & policies", "Payment"];
const when = (iso) => new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" });
const hour = (iso) => new Date(iso).toLocaleTimeString("en-US", { timeZone: "Asia/Karachi", hour: "numeric", minute: "2-digit" });

async function send(url, body) {
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data, error: data.error || Object.values(data.errors ?? {}).join(" ") || "Something went wrong." };
  } catch {
    return { ok: false, data: {}, error: "Check your connection and try again." };
  }
}

function Details({ onDone }) {
  const [mode, setMode] = useState("signup");
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", password: "", confirmPassword: "", role: "client" });
  const [code, setCode] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (mode === "signup" && form.password !== form.confirmPassword) return setError("The passwords don't match.");
    setBusy(true);
    setError("");
    const r = mode === "login"
      ? await send("/api/auth/login", { email: form.email, password: form.password })
      : await send("/api/auth/register", { action: code === null ? "send-code" : "verify-code", registration: form, code });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    if (r.data.passwordChangeRequired) return setError("Change your password on the login page, then book again.");
    if (mode === "login" && r.data.redirectTo !== "/dashboard")
      return setError("Sign in with a client account to book a session.");
    if (r.data.codeSent) return setCode("");
    onDone();
  }

  const input = (key, label, type = "text") => (
    <label>{label}<input type={type} required value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></label>
  );

  return (
    <form className={s.form} onSubmit={submit}>
      {code !== null ? (
        <>
          <label>Code sent to {form.email}<input required inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} /></label>
          <button type="button" className={s.link} onClick={() => setCode(null)}>Edit details or resend</button>
        </>
      ) : (
        <>
          {mode === "signup" && input("fullName", "Full name")}
          {input("email", "Email", "email")}
          {mode === "signup" && input("phone", "Phone", "tel")}
          {input("password", "Password", "password")}
          {mode === "signup" && input("confirmPassword", "Confirm password", "password")}
          <button type="button" className={s.link} onClick={() => { setMode(mode === "signup" ? "login" : "signup"); setError(""); }}>
            {mode === "signup" ? "I already have an account" : "Create a new account"}
          </button>
        </>
      )}
      {error && <p className={s.error} role="alert">{error}</p>}
      <button className={s.btn} disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Log in and continue" : code === null ? "Send code" : "Verify and continue"}</button>
    </form>
  );
}

export default function BookingFlow({ psychologist: p, signedIn }) {
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState("video");
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState(null);
  const [startsAt, setStartsAt] = useState("");
  const [booking, setBooking] = useState(null);
  const [authed, setAuthed] = useState(signedIn);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [today, setToday] = useState("");
  const sessionMinutes = p.sessionMinutes || 50;
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [recordingConsent, setRecordingConsent] = useState(false);
  const steps = authed ? CLIENT_STEPS : GUEST_STEPS;
  const termsStep = authed ? 2 : 3;
  const paymentStep = termsStep + 1;

  useEffect(() => setToday(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" })), []);
  useEffect(() => {
    if (!date || step !== 1) return;
    let live = true;
    setSlots(null);
    fetch(`/api/booking/slots?psychologistId=${encodeURIComponent(p.id)}&date=${date}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => live && setSlots(d.slots))
      .catch(() => { if (live) { setSlots([]); setError("We couldn't load times. Try the date again."); } });
    return () => { live = false; };
  }, [date, step, p.id]);

  async function hold() {
    setBusy(true);
    setError("");
    const r = await send("/api/booking", {
      psychologistId: p.id,
      startsAt,
      mode,
      termsAccepted,
      recordingConsent,
    });
    setBusy(false);
    if (r.ok) { setBooking(r.data.booking); return setStep(3); }
    setError(r.error);
    if (r.status === 401) { setAuthed(false); return setStep(2); }
    setStartsAt("");
    setStep(1);
  }

  async function pay() {
    setBusy(true);
    const r = await send("/api/booking/pay", { bookingId: booking.id });
    setBusy(false);
    if (r.ok && r.data.url) return window.location.assign(r.data.url);
    setError(r.error);
  }

  const next = (
    <button
      className={s.btn}
      disabled={busy || (step === 1 && !startsAt) || (step === termsStep && !termsAccepted)}
      onClick={() => {
        if (step < 1) setStep(step + 1);
        else if (step === 1) setStep(2);
        else if (step === termsStep) hold();
      }}
    >
      {busy ? "Please wait…" : "Continue"}
    </button>
  );

  return (
    <MotionConfig reducedMotion="user">
      <main className={s.root}>
        <ol className={s.steps} style={{ "--p": step / (steps.length - 1), "--step-count": steps.length }}>
          {steps.map((label, i) => (
            <li key={label} className={i < step ? s.done : i === step ? s.now : ""} aria-current={i === step ? "step" : undefined}>
              <b>{i < step ? "✓" : i + 1}</b><span>{label}</span>
            </li>
          ))}
        </ol>

        <div className={s.grid}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.section key={step} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }}>
              {step === 0 && (
                <>
                  <h1>How would you like to meet?</h1>
                  <div className={s.options}>
                    {[["video", "Video call"], ["audio", "Audio call"]].map(([value, label]) => (
                      <button key={value} aria-pressed={mode === value} onClick={() => setMode(value)}>{label}<small>{sessionMinutes} minutes</small></button>
                    ))}
                  </div>
                  {next}
                </>
              )}
              {step === 1 && (
                <>
                  <h1>Choose a date and time</h1>
                  <label>Date (Pakistan time)<input type="date" min={today} value={date} onChange={(e) => { setDate(e.target.value); setStartsAt(""); setError(""); }} /></label>
                  <div className={s.options}>
                    {date && slots === null && <p role="status">Loading times…</p>}
                    {slots?.length === 0 && <p>No free times on this date. Try another day.</p>}
                    {date && slots?.map((t) => <button key={t} aria-pressed={startsAt === t} onClick={() => setStartsAt(t)}>{hour(t)}</button>)}
                  </div>
                  {next}
                </>
              )}
              {step === 2 && (
                <>
                  {!authed && (
                    <>
                      <h1>Tell us who you are</h1>
                      <Details onDone={() => { setAuthed(true); setStep(2); }} />
                    </>
                  )}
                </>
              )}
              {step === termsStep && (
                <div className={s.policy}>
                  <h1>Terms &amp; policies</h1>
                  <p>Please review these points before continuing with your consultation:</p>
                  <ul>
                    <li>Your booking and contact details will be shared with the psychologist you selected so they can provide the consultation.</li>
                    <li>Consultations are private, with limits where disclosure is required by law or needed to address an immediate safety concern.</li>
                    <li>Sakoon is not an emergency service. If you are in immediate danger, contact your local emergency service.</li>
                    <li>Recording is optional and requires your separate permission below. Your permission choice is saved with this booking.</li>
                  </ul>
                  <label className={s.consent}>
                    <input type="checkbox" checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} />
                    <span>I have read these terms and policies and agree to continue with this online consultation.</span>
                  </label>
                  <label className={s.consent}>
                    <input type="checkbox" checked={recordingConsent} onChange={(event) => setRecordingConsent(event.target.checked)} />
                    <span>Optional: I consent to this session being recorded if recording is available. If this box is not checked, the session must not be recorded.</span>
                  </label>
                  {next}
                </div>
              )}
              {step === paymentStep && booking && (
                <>
                  <h1>Payment</h1>
                  <p>Your time is held until {hour(booking.holdExpiresAt)}.</p>
                  <p>Recording permission: {booking.recordingConsent ? "Allowed" : "Not allowed"}.</p>
                  <button className={s.btn} disabled={busy} onClick={pay}>{busy ? "Please wait…" : `Pay Rs ${booking.fee.toLocaleString("en-PK")}`}</button>
                </>
              )}
              {error && <p className={s.error} role="alert">{error}</p>}
              {step > 0 && <button className={s.link} disabled={busy} onClick={() => { setStep(step === paymentStep ? termsStep : step - 1); setError(""); }}>Back</button>}
            </motion.section>
          </AnimatePresence>

          <aside>
            <h2>{p.name}</h2>
            <p>{p.title}</p>
            <dl>
              <dt>Session</dt><dd>{mode === "video" ? "Video" : "Audio"}, {sessionMinutes} minutes</dd>
              <dt>Time</dt><dd>{startsAt ? when(startsAt) : "Not chosen"}</dd>
              <dt>Fee</dt><dd>{p.fee ? `Rs ${p.fee.toLocaleString("en-PK")}` : "Not listed"}</dd>
            </dl>
          </aside>
        </div>
      </main>
    </MotionConfig>
  );
}
