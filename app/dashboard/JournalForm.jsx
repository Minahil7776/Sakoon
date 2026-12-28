"use client";

import { useActionState, useEffect, useRef } from "react";
import { savePrivateJournalEntry } from "./actions";
import s from "./dashboard.module.css";

const initialState = { ok: false, error: null };

export default function JournalForm() {
  const [state, formAction, pending] = useActionState(
    savePrivateJournalEntry,
    initialState
  );
  const formRef = useRef(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className={s.journalForm}>
      <label htmlFor="journal-title">Title <span>(optional)</span></label>
      <input
        id="journal-title"
        name="title"
        type="text"
        maxLength={100}
        placeholder="Give this reflection a title"
      />

      <label htmlFor="journal-content">Your private note</label>
      <textarea
        id="journal-content"
        name="content"
        rows={5}
        maxLength={5000}
        required
        placeholder="Write what’s on your mind..."
        aria-describedby="journal-privacy"
      />
      <small id="journal-privacy">Only you can see your private journal.</small>

      {state.error && <p className={s.formError} role="alert">{state.error}</p>}
      {state.ok && <p className={s.formSuccess} role="status">Your note was saved privately.</p>}

      <button className={s.btn} type="submit" disabled={pending}>
        {pending ? "Saving..." : "Save private note"}
      </button>
    </form>
  );
}
