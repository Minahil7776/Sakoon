"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { TITLES, SPECIALIZATIONS } from "@/lib/options.mjs";
import s from "./auth.module.css";

const LOGIN_API = "/api/auth/login";
const REGISTER_API = "/api/auth/register";
const PASSWORD_PATH = "/change-password";
const HOME = { client: "/dashboard", psychologist: "/psychologist" };

const EMPTY = {
  fullName: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
  title: "",
  specialization: "",
  role: "client",
};

export default function AuthScreen({ initialMode = "login", resetToken = "" }) {
  const [mode, setMode] = useState(initialMode);
  const [f, setF] = useState(EMPTY);
  const [code, setCode] = useState("");
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [wait, setWait] = useState(0);
  const [openSelect, setOpenSelect] = useState("");

  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const set = (key, value) => {
    setF((values) => ({ ...values, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined, form: undefined }));
  };

  const go = (next) => {
    setMode(next);
    setErrors({});
    setCode("");
    if (next !== "code") {
      window.history.replaceState(null, "", next === "login" ? "/login" : "/register");
    }
  };

  async function post(url, body) {
    setBusy(true);
    setErrors({});
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) return data;
      setErrors(data.errors ?? { form: "Something went wrong. Please try again." });
    } catch {
      setErrors({ form: "We couldn't reach the server. Check your connection and try again." });
    } finally {
      setBusy(false);
    }
    return null;
  }

  function signupErrors() {
    const found = {};
    if (f.fullName.trim().length < 2) found.fullName = "Enter your full name.";
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) found.email = "Enter a valid email address.";
    if (!/^\+?[0-9\s-]{7,18}$/.test(f.phone.trim())) found.phone = "Enter a valid phone number.";
    if (f.password.length < 8) found.password = "Use at least 8 characters.";
    else if (!/[A-Za-z]/.test(f.password)) found.password = "Include at least one letter.";
    else if (!/[0-9]/.test(f.password)) found.password = "Include at least one number.";
    if (f.confirmPassword !== f.password) found.confirmPassword = "The passwords don't match.";
    if (f.role === "psychologist") {
      if (!TITLES.includes(f.title)) found.title = "Choose your professional title.";
      if (!SPECIALIZATIONS.includes(f.specialization)) found.specialization = "Choose your main area of practice.";
    }
    return found;
  }

  async function sendCode() {
    const found = signupErrors();
    if (Object.keys(found).length) {
      setErrors(found);
      return;
    }
    const data = await post(REGISTER_API, { action: "send-code", registration: f });
    if (data) {
      go("code");
      setWait(60);
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (mode === "signup") return sendCode();
    if (mode === "forgot") {
      const data = await post("/api/auth/forgot-password", { email: f.email });
      if (data) setMode("forgotSent");
      return;
    }
    if (mode === "reset") {
      if (f.password !== f.confirmPassword) {
        setErrors({ confirmPassword: "Passwords do not match." });
        return;
      }
      const data = await post("/api/auth/reset-password", {
        token: resetToken,
        password: f.password,
        confirmPassword: f.confirmPassword,
      });
      if (data) setMode("resetDone");
      return;
    }
    if (["forgotSent", "resetDone", "resetInvalid"].includes(mode)) return;
    if (mode === "code") {
      const data = await post(REGISTER_API, { action: "verify-code", registration: f, code });
      if (data) window.location.assign(HOME[f.role]);
      return;
    }
    const data = await post(LOGIN_API, { email: f.email, password: f.password });
    if (data) {
      const redirectTo = data.passwordChangeRequired
        ? PASSWORD_PATH
        : ["/admin", "/psychologist", "/dashboard"].includes(data.redirectTo)
          ? data.redirectTo
          : "/dashboard";
      window.location.assign(redirectTo);
    }
  }

  const shown = mode === "login"
    ? ["email", "password"]
    : mode === "forgot"
      ? ["email"]
      : mode === "reset"
        ? ["password", "confirmPassword"]
        : mode === "code"
          ? ["verificationCode"]
          : mode === "signup"
            ? Object.keys(EMPTY).filter((key) =>
                key !== "role" &&
                (f.role === "psychologist" || (key !== "title" && key !== "specialization"))
              )
            : [];
  const general = Object.entries(errors)
    .filter(([key, value]) => value && !shown.includes(key))
    .map(([, value]) => value)
    .join(" ");

  const field = (key, label, props) => (
    <label className={s.field} key={key}>
      {label}
      <input
        name={key}
        value={f[key]}
        onChange={(event) => set(key, event.target.value)}
        aria-invalid={!!errors[key]}
        required
        {...props}
      />
      {errors[key] && <span role="alert">{errors[key]}</span>}
    </label>
  );

  const passwordField = (key, label, props) => (
    <label className={s.field} key={key}>
      {label}
      <span className={s.passwordWrap}>
        <input
          name={key}
          value={f[key]}
          onChange={(event) => set(key, event.target.value)}
          type={show ? "text" : "password"}
          aria-invalid={!!errors[key]}
          required
          {...props}
        />
        <button
          type="button"
          className={s.passwordToggle}
          onClick={() => setShow((visible) => !visible)}
          aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={show}
        >
          {show ? (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 3l18 18M10.6 10.7a2 2 0 002.7 2.7M9.4 4.5A10.8 10.8 0 0112 4c5.5 0 9.5 5.2 9.5 8a8.8 8.8 0 01-2.1 3.5M6.6 6.6A10.4 10.4 0 002.5 12c0 2.8 4 8 9.5 8a9.4 9.4 0 004.1-.9" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M2.5 12c0-2.8 4-8 9.5-8s9.5 5.2 9.5 8-4 8-9.5 8-9.5-5.2-9.5-8zM12 15.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z" />
            </svg>
          )}
        </button>
      </span>
      {errors[key] && <span role="alert">{errors[key]}</span>}
    </label>
  );

  const title = {
    login: "Welcome back",
    signup: "Create your account",
    code: "Check your email",
    forgot: "Forgot your password?",
    forgotSent: "Check your email",
    reset: "Set a new password",
    resetDone: "Password updated",
    resetInvalid: "Reset link unavailable",
  }[mode];
  const action = {
    login: "Log in",
    signup: "Send verification code",
    code: "Verify and create account",
    forgot: "Send reset link",
    reset: "Reset password",
  }[mode];

  return (
    <MotionConfig reducedMotion="user">
      <main className={s.root}>
        <aside>
          <Link href="/" className={s.logo}>
            <img src="/sakoon_logo.jfif" alt="" aria-hidden="true" />
            <span>Sakoon</span>
          </Link>
          <svg viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <motion.circle cx="300" r="105" fill="#F7F3EA" initial={{ cy: 640 }} animate={{ cy: mode === "login" ? 390 : mode === "signup" ? 330 : 280 }} transition={{ duration: 2, ease: [0.16, 1, 0.3, 1] }} />
            <path className={s.far} d="M-60 470Q120 370 300 460T660 440V800H-60Z" fill="#1F7A73" />
            <path className={s.near} d="M-60 540Q180 490 320 555T660 530V800H-60Z" fill="#0d2321" />
            {[0, 1, 2].map((index) => (
              <ellipse key={index} className={s.ripple} style={{ animationDelay: `${index * -2.5}s` }} cx="300" cy="640" rx="160" ry="26" fill="none" stroke="#9FD8CF" />
            ))}
          </svg>
          <p>A quiet place to begin.</p>
        </aside>

        <div className={s.side}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.form
              key={mode}
              onSubmit={submit}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.3 }}
              noValidate
            >
              <h1>{title}</h1>

              {mode === "signup" && (
                <div className={s.roles} role="group" aria-label="Account type">
                  {[["client", "I’m looking for support"], ["psychologist", "I’m a psychologist"]].map(([role, label]) => (
                    <button type="button" key={role} aria-pressed={f.role === role} onClick={() => set("role", role)}>
                      {f.role === role && <motion.i layoutId="role" />}
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              )}

              {mode === "code" ? (
                <>
                  <p>Enter the 6-digit code sent to {f.email}. It expires in 10 minutes.</p>
                  <label className={s.field}>
                    Verification code
                    <input
                      className={s.code}
                      value={code}
                      onChange={(event) => {
                        setCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                        setErrors({});
                      }}
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]{6}"
                      required
                      autoFocus
                    />
                    {errors.verificationCode && <span role="alert">{errors.verificationCode}</span>}
                  </label>
                </>
              ) : ["forgotSent", "resetDone", "resetInvalid"].includes(mode) ? (
                <p>
                  {mode === "forgotSent"
                    ? "If an account exists for that email, a reset link has been sent. Check your inbox."
                    : mode === "resetDone"
                      ? "Your password has been updated. You can now sign in."
                      : "This reset link is invalid or has expired. Request a new one."}
                </p>
              ) : (
                <>
                  {mode === "signup" && field("fullName", "Full name", { autoComplete: "name" })}
                  {["login", "signup", "forgot"].includes(mode) && field("email", "Email", { type: "email", autoComplete: "email" })}
                  {mode === "signup" && field("phone", "Phone", { type: "tel", autoComplete: "tel", placeholder: "+92 300 1234567" })}
                  {mode === "signup" && f.role === "psychologist" && (
                    <div className={s.practiceFields}>
                      <label className={s.field}>
                        Professional title
                        <span className={s.selectWrap}>
                          <select
                            value={f.title}
                            onChange={(event) => {
                              set("title", event.target.value);
                              setOpenSelect("");
                            }}
                            onPointerDown={() => setOpenSelect((current) => current === "title" ? "" : "title")}
                            onKeyDown={() => setOpenSelect("title")}
                            onBlur={() => setOpenSelect("")}
                            aria-invalid={!!errors.title}
                            required
                          >
                            <option value="">Select...</option>
                            {TITLES.map((item) => <option key={item} value={item}>{item}</option>)}
                          </select>
                          <svg className={openSelect === "title" ? s.chevronOpen : ""} viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg>
                        </span>
                        {errors.title && <span role="alert">{errors.title}</span>}
                      </label>
                      <label className={s.field}>
                        Main specialization
                        <span className={s.selectWrap}>
                          <select
                            value={f.specialization}
                            onChange={(event) => {
                              set("specialization", event.target.value);
                              setOpenSelect("");
                            }}
                            onPointerDown={() => setOpenSelect((current) => current === "specialization" ? "" : "specialization")}
                            onKeyDown={() => setOpenSelect("specialization")}
                            onBlur={() => setOpenSelect("")}
                            aria-invalid={!!errors.specialization}
                            required
                          >
                            <option value="">Select...</option>
                            {SPECIALIZATIONS.map((item) => <option key={item} value={item}>{item}</option>)}
                          </select>
                          <svg className={openSelect === "specialization" ? s.chevronOpen : ""} viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg>
                        </span>
                        {errors.specialization && <span role="alert">{errors.specialization}</span>}
                      </label>
                    </div>
                  )}
                  {["login", "signup", "reset"].includes(mode) &&
                    passwordField("password", mode === "reset" ? "New password" : "Password", {
                      autoComplete: mode === "login" ? "current-password" : "new-password",
                    })}
                  {["signup", "reset"].includes(mode) &&
                    passwordField("confirmPassword", "Confirm password", { autoComplete: "new-password" })}
                  {mode === "reset" && <p>Use at least 8 characters, including a letter and a number.</p>}
                  {mode === "login" && (
                    <Link href="/forgot-password" className={s.link}>
                      Forgot password?
                    </Link>
                  )}
                </>
              )}

              {general && <motion.p className={s.error} role="alert" animate={{ x: [0, -8, 8, -4, 0] }}>{general}</motion.p>}

              {action && (
                <button className={s.submit} disabled={busy}>
                  {busy && <i className={s.spin} />}
                  {busy ? "Please wait" : action}
                </button>
              )}

              {mode === "code" ? (
                <p>
                  <button type="button" className={s.link} disabled={busy || wait > 0} onClick={sendCode}>
                    {wait ? `Resend in ${wait}s` : "Resend code"}
                  </button>
                  {" · "}
                  <button type="button" className={s.link} onClick={() => go("signup")}>Edit details</button>
                </p>
              ) : ["login", "signup"].includes(mode) ? (
                <p>
                  {mode === "login" ? "New to Sakoon? " : "Already have an account? "}
                  <button type="button" className={s.link} disabled={busy} onClick={() => go(mode === "login" ? "signup" : "login")}>
                    {mode === "login" ? "Create an account" : "Log in"}
                  </button>
                </p>
              ) : mode === "forgot" ? (
                <p>Remembered it? <Link href="/login" className={s.link}>Log in</Link></p>
              ) : mode === "forgotSent" ? (
                <p><Link href="/login" className={s.link}>Back to sign in</Link></p>
              ) : mode === "reset" ? (
                <p>Remembered it? <Link href="/login" className={s.link}>Log in</Link></p>
              ) : mode === "resetDone" ? (
                <p><Link href="/login" className={s.link}>Sign in</Link></p>
              ) : (
                <p><Link href="/forgot-password" className={s.link}>Request another link</Link></p>
              )}
            </motion.form>
          </AnimatePresence>
        </div>
      </main>
    </MotionConfig>
  );
}
