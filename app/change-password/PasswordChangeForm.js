"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PasswordField } from "@/components/Field";

export default function PasswordChangeForm() {
  const router = useRouter();
  const [values, setValues] = useState({ password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const set = (key) => (event) => setValues((current) => ({ ...current, [key]: event.target.value }));

  async function onSubmit(event) {
    event.preventDefault();
    if (loading) return;
    const localErrors = {};
    if (values.password.length < 12) localErrors.password = "Use a password with at least 12 characters.";
    if (values.password === values.confirmPassword && values.password.length > 0) {
      if (Object.keys(localErrors).length) return setErrors(localErrors);
    } else {
      localErrors.confirmPassword = "Passwords do not match.";
    }
    if (Object.keys(localErrors).length) return setErrors(localErrors);

    setLoading(true);
    setErrors({});
    try {
      const response = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json();
      if (!response.ok)
        return setErrors(data.errors ?? { form: "Something went wrong. Please try again." });
      router.replace("/admin");
      router.refresh();
    } catch {
      setErrors({ form: "Can't reach Sakoon. Check your internet connection and try again." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate aria-busy={loading}>
      {errors.form && <div className="alert" role="alert">{errors.form}</div>}
      <PasswordField id="password" label="New password" autoComplete="new-password"
        minLength={12} value={values.password} onChange={set("password")}
        error={errors.password} required />
      <PasswordField id="confirmPassword" label="Confirm new password" autoComplete="new-password"
        minLength={12} value={values.confirmPassword} onChange={set("confirmPassword")}
        error={errors.confirmPassword} required />
      <button className="btn" disabled={loading}>
        {loading ? "Updating password…" : "Set new password"}
      </button>
    </form>
  );
}
