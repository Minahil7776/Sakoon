"use client";

import { useActionState, useEffect, useState } from "react";
import { updatePrivateJournalEntry } from "../actions";
import s from "../dashboard.module.css";

const initialState = { ok: false, error: null };

export default function JournalEntryCard({ entry }) {
  const [state, formAction, pending] = useActionState(updatePrivateJournalEntry, initialState);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (state.ok) setEditing(false);
  }, [state]);

  return (
    <article className={s.journalEntry}>
      <div className={s.head}>
        <strong>{entry.title || "Personal reflection"}</strong>
        <small>
          <time dateTime={entry.updatedAt.toISOString()}>
            {new Intl.DateTimeFormat("en", {
              dateStyle: "long",
              timeStyle: "short",
              timeZone: "Asia/Karachi",
            }).format(entry.updatedAt)}
          </time>
        </small>
      </div>

      {editing ? (
        <form action={formAction} className={s.journalEditForm}>
          <input type="hidden" name="id" value={entry.id} />
          <label>
            Title <span>(optional)</span>
            <input name="title" type="text" maxLength={100} defaultValue={entry.title ?? ""} />
          </label>
          <label>
            Private note
            <textarea name="content" maxLength={5000} required defaultValue={entry.content} />
          </label>
          {state.error && <p className={s.formError} role="alert">{state.error}</p>}
          <div className={s.journalEntryActions}>
            <button className={s.btn} type="submit" disabled={pending}>
              {pending ? "Saving..." : "Save changes"}
            </button>
            <button className={s.ghost} type="button" disabled={pending} onClick={() => setEditing(false)}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <div className={s.journalEntryBody}>
            <p>{entry.content}</p>
          </div>
          <div className={s.journalEntryActions}>
            <button className={s.ghost} type="button" onClick={() => setEditing(true)}>
              Edit note
            </button>
          </div>
        </>
      )}
    </article>
  );
}
