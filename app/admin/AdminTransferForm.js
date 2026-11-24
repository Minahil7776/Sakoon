"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import { PasswordField } from "@/components/Field";
import { transferAdminAccess } from "./actions";

export default function AdminTransferForm() {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [formError, setFormError] = useState("");
  const [completion, setCompletion] = useState(null);
  const [transferredEmail, setTransferredEmail] = useState("");
  const [passwordIncluded, setPasswordIncluded] = useState(false);
  const [accountReused, setAccountReused] = useState(false);

  const submit = (event) => {
    event.preventDefault();
    if (password !== confirmPassword) {
      setFormError("Passwords do not match.");
      return;
    }
    setFormError("");
    setError("");
    setConfirming(true);
  };
  const confirm = () =>
    start(async () => {
      const result = await transferAdminAccess({ email, password, confirmPassword });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setTransferredEmail(email);
      setCompletion(result.emailSent ? "sent" : "failed");
      setPasswordIncluded(result.passwordIncluded);
      setAccountReused(result.accountReused);
      setConfirming(false);
      setPassword("");
      setConfirmPassword("");
    });

  return (
    <>
      {completion ? (
        <div className={`a-admin-transfer-result ${completion}`} role="status">
          <p>
            {accountReused
              ? "The existing admin account was prepared with the new password. "
              : "A new admin account was prepared. "}
            {`The transfer is pending. Your admin access remains active until ${transferredEmail} signs in and sets a new password. `}
            {completion === "sent"
              ? passwordIncluded
                ? `Temporary credentials were sent to ${transferredEmail}.`
                : `A notification was sent to ${transferredEmail}. The temporary password was not emailed; share it separately through a secure channel.`
              : `The notification email could not be sent. Your admin access remains active; share the sign-in details through a secure channel if you still want to proceed.`}
          </p>
          <Link className="a-btn" href="/admin">Return to admin dashboard</Link>
        </div>
      ) : (
        <>
          <form className="a-admin-transfer" onSubmit={submit}>
            <label>
              New admin email
              <input name="email" type="email" autoComplete="email" value={email}
                onChange={(event) => { setEmail(event.target.value); setFormError(""); }} required />
            </label>
            <PasswordField id="new-admin-password" label="New admin password (12+ characters)"
              minLength={12} autoComplete="new-password" value={password}
              onChange={(event) => { setPassword(event.target.value); setFormError(""); }} required />
            <PasswordField id="confirm-admin-password" label="Confirm new admin password"
              minLength={12} autoComplete="new-password" value={confirmPassword}
              onChange={(event) => { setConfirmPassword(event.target.value); setFormError(""); }} required />
            <button className="a-btn solid danger" type="submit">Transfer admin access</button>
          </form>
          {formError && <p className="a-err" role="alert">{formError}</p>}
          <p className="a-admin-transfer-hint">Your admin access stays active until the replacement signs in and changes their temporary password.</p>
        </>
      )}
      <ConfirmDialog
        open={confirming}
        title="Start admin transfer?"
        body="Your current admin account stays active while the replacement account is pending. Other active admin accounts are deactivated only after the replacement signs in and sets a new password. If they cannot sign in, your access remains unchanged."
        confirmLabel="Start transfer"
        tone="danger"
        pending={pending}
        error={error}
        onConfirm={confirm}
        onClose={() => { setConfirming(false); setError(""); }}
      />
    </>
  );
}
