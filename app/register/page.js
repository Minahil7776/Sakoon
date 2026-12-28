"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import AuthShell from "@/components/AuthShell";
import { Field, PasswordField, SelectField } from "@/components/Field";
import { TITLES, SPECIALIZATIONS } from "@/lib/options.mjs";

const ROLES = [
  { value: "client", title: "I’d like support", text: "Find and book a psychologist." },
  { value: "psychologist", title: "I’m a psychologist", text: "Offer sessions and manage my schedule." },
];

// Which step each field lives on, so a server error sends the person back to the right screen.
const STEP_OF = {
  fullName: 2, email: 2, phone: 2, password: 2, confirmPassword: 2,
  title: 3, specialization: 3,
};

const EMPTY = {
  fullName: "", email: "", phone: "", password: "", confirmPassword: "",
  title: "", specialization: "",
};

function localErrors(step, v) {
  const e = {};
  if (step === 2) {
    if (v.fullName.trim().length < 2) e.fullName = "Enter your full name.";
    if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) e.email = "Enter a valid email address.";
    if (!/^\+?[0-9\s-]{7,18}$/.test(v.phone.trim())) e.phone = "Enter a valid phone number, for example +92 300 1234567.";
    if (v.password.length < 8) e.password = "Use at least 8 characters.";
    else if (!/[A-Za-z]/.test(v.password)) e.password = "Include at least one letter.";
    else if (!/[0-9]/.test(v.password)) e.password = "Include at least one number.";
    if (v.confirmPassword !== v.password) e.confirmPassword = "Passwords do not match.";
  }
  if (step === 3) {
    if (!v.title) e.title = "Choose your professional title.";
    if (!v.specialization) e.specialization = "Choose your specialization.";
  }
  return e;
}

export default function RegisterPage() {
  const [step, setStep] = useState(1);
  const [role, setRole] = useState("client");
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [resendIn, setResendIn] = useState(0);

  const isPsy = role === "psychologist";
  const last = isPsy ? 3 : 2;
  const verificationStep = last + 1;
  const progressStep = step - 1;
  const progressTotal = verificationStep - 1;
  const set = (k) => (e) => setValues((v) => ({ ...v, [k]: e.target.value }));
  const err = (k) => errors[k];

  useEffect(() => {
    if (step !== verificationStep || resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((n) => Math.max(0, n - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendIn, step, verificationStep]);

  async function sendVerificationCode() {
    setLoading(true);
    setErrors({});
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send-code", registration: { ...values, role } }),
      });
      const data = await res.json();
      if (!res.ok) {
        const errs = data.errors ?? { form: "Something went wrong. Please try again." };
        const steps = Object.keys(errs).map((k) => STEP_OF[k]).filter(Boolean);
        if (steps.length) setStep(Math.min(...steps));
        return setErrors(errs);
      }
      setVerificationCode("");
      setResendIn(60);
      setStep(verificationStep);
    } catch {
      setErrors({ form: "Can't reach Sakoon. Check your internet connection and try again." });
    } finally {
      setLoading(false);
    }
  }

  async function verifyAndCreateAccount() {
    setLoading(true);
    setErrors({});
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify-code",
          registration: { ...values, role },
          code: verificationCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const errs = data.errors ?? { form: "Something went wrong. Please try again." };
        const steps = Object.keys(errs).map((k) =>
          k === "verificationCode" ? verificationStep : STEP_OF[k]
        ).filter(Boolean);
        if (steps.length) setStep(Math.min(...steps));
        return setErrors(errs);
      }
      window.location.replace("/dashboard");
    } catch {
      setErrors({ form: "Can't reach Sakoon. Check your internet connection and try again." });
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e) {
    e.preventDefault();
    if (loading) return;
    if (step === verificationStep) {
      if (!/^\d{6}$/.test(verificationCode))
        return setErrors({ verificationCode: "Enter the 6-digit code from your email." });
      return verifyAndCreateAccount();
    }
    const found = localErrors(step, values);
    if (Object.keys(found).length) return setErrors(found);
    setErrors({});
    if (step < last) setStep(step + 1);
    else sendVerificationCode();
  }

  const heading = {
    2: ["Your details", isPsy ? "We’ll use these to contact you about your application." : "We’ll use these to confirm your bookings."],
    3: ["Your practice", "This appears on your public profile. You can change it any time."],
  }[step];

  return (
    <AuthShell>
      {step > 1 && (
        <div className="progress" role="progressbar" aria-valuemin={1} aria-valuemax={progressTotal} aria-valuenow={progressStep}
          aria-label={`Step ${progressStep} of ${progressTotal}`}>
          <span style={{ width: `${(progressStep / progressTotal) * 100}%` }} />
        </div>
      )}

      {step === 1 ? (
        <>
          <h1>Create your account</h1>
          <p className="lead">How will you use Sakoon?</p>
          <div className="roles" role="radiogroup" aria-label="Account type">
            {ROLES.map((r) => (
              <button type="button" key={r.value} role="radio" aria-checked={role === r.value}
                className={`role ${role === r.value ? "on" : ""}`} onClick={() => setRole(r.value)}>
                <strong>{r.title}</strong>
                <span>{r.text}</span>
              </button>
            ))}
          </div>
          <button className="btn" type="button" onClick={() => setStep(2)}>Continue</button>
        </>
      ) : (
        <>
          <button type="button" className="back" onClick={() => { setErrors({}); setStep(step - 1); }}>← Back</button>
          <h1>{step === verificationStep ? "Verify your email" : heading[0]}</h1>
          <p className="lead">
            {step === verificationStep
              ? `We sent a 6-digit code to ${values.email}. Enter it below to finish creating your account.`
              : heading[1]}
          </p>

          <form onSubmit={onSubmit} noValidate aria-busy={loading}>
            {errors.form && <div className="alert" role="alert">{errors.form}</div>}

            {step === verificationStep && (
              <Field id="verificationCode" label="Verification code" type="text" inputMode="numeric"
                autoComplete="one-time-code" maxLength={6} value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                error={err("verificationCode")} hint="The code expires in 10 minutes." required />
            )}

            {step === 2 && (
              <>
                <Field id="fullName" label="Full name" autoComplete="name" value={values.fullName}
                  onChange={set("fullName")} error={err("fullName")} required />
                <Field id="email" label="Email" type="email" autoComplete="email" inputMode="email"
                  value={values.email} onChange={set("email")} error={err("email")} required />
                <Field id="phone" label="Phone number" type="tel" autoComplete="tel" inputMode="tel"
                  placeholder="+92 300 1234567" value={values.phone} onChange={set("phone")} error={err("phone")} required />
                <PasswordField id="password" autoComplete="new-password" value={values.password}
                  onChange={set("password")} error={err("password")}
                  hint="At least 8 characters, with a letter and a number." required />
                <PasswordField id="confirmPassword" label="Confirm password" autoComplete="new-password"
                  value={values.confirmPassword} onChange={set("confirmPassword")}
                  error={err("confirmPassword")} required />
              </>
            )}

            {step === 3 && isPsy && (
              <>
                <SelectField id="title" label="Professional title" options={TITLES} value={values.title}
                  onChange={set("title")} error={err("title")} />
                <SelectField id="specialization" label="Specialization" options={SPECIALIZATIONS}
                  value={values.specialization} onChange={set("specialization")} error={err("specialization")}
                  hint="You can add more specializations after signing up." />
                
              </>
            )}

            <button className="btn" disabled={loading}>
              {loading
                ? (step === verificationStep ? "Verifying…" : "Sending code…")
                : step === verificationStep ? "Verify and create account" : step < last ? "Continue" : "Register"}
            </button>
            {step === verificationStep && (
              <button type="button" className="back" disabled={loading || resendIn > 0}
                onClick={sendVerificationCode}>
                {resendIn > 0 ? `Resend code in ${resendIn}s` : "Resend code"}
              </button>
            )}
            {step === last && <p className="fine">By registering you agree to our Terms of Service and Privacy Policy.</p>}
          </form>
        </>
      )}

      <p className="switch">Already have an account? <Link href="/login">Sign in</Link></p>
    </AuthShell>
  );
}
