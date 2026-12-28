"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Activities from "./Activities";
import JournalForm from "./JournalForm";
import s from "./dashboard.module.css";

const LINKS = {
  find: "/dashboard/psychologists",
  appointments: "/dashboard/appointments",
};

function When({ value }) {
  const [text, setText] = useState("");

  useEffect(() => {
    setText(
      new Date(value).toLocaleString([], {
        dateStyle: "medium",
        timeStyle: "short",
      })
    );
  }, [value]);

  return <time dateTime={new Date(value).toISOString()}>{text}</time>;
}

function Greeting({ name }) {
  const [now, setNow] = useState(null);
  useEffect(() => setNow(new Date()), []);

  const hour = now?.getHours();
  const greeting = !now
    ? "Welcome"
    : hour < 12
      ? "Good morning"
      : hour < 17
        ? "Good afternoon"
        : "Good evening";

  return (
    <header className={s.welcome}>
      <div>
        <h1>{greeting}{name ? `, ${name}` : ""}</h1>
        <p>Take things at your own pace.</p>
      </div>
      <p>
        {now?.toLocaleDateString([], {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })}
      </p>
    </header>
  );
}

function Panel({ title, href, link, children }) {
  return (
    <section className={s.panel}>
      <div className={s.head}>
        <h2>{title}</h2>
        {href && <Link href={href}>{link}</Link>}
      </div>
      {children}
    </section>
  );
}

export default function Dashboard({
  user,
  careDuration,
  completedSessions = 0,
  upcomingCount = 0,
  appointments = [],
  history = [],
  notes = [],
  notesCount = notes.length,
  journalEntries = [],
}) {
  return (
    <div className={s.root}>
      <Greeting name={user?.firstName} />

      <dl className={s.overview}>
        <div>
          <dt>Care duration</dt>
          <dd>{careDuration || "Not started"}</dd>
        </div>
        <div>
          <dt>Completed sessions</dt>
          <dd>{completedSessions}</dd>
        </div>
        <div>
          <dt>Upcoming sessions</dt>
          <dd>{upcomingCount}</dd>
        </div>
        <div>
          <dt>Notes shared with you</dt>
          <dd>{notesCount}</dd>
        </div>
      </dl>

      <Panel
        title="Upcoming consultations"
        href={LINKS.appointments}
        link="View calendar"
      >
        {appointments.length === 0 ? (
          <div className={s.emptyState}>
            <p>No upcoming sessions. Book when you’re ready.</p>
            <Link href={LINKS.find} className={s.btn}>
              Find a psychologist
            </Link>
          </div>
        ) : (
          appointments.map((appointment) => (
            <div key={appointment.id} className={s.row}>
              <div>
                <strong>{appointment.doctorName}</strong>
                <span>
                  <When value={appointment.startsAt} />
                  {appointment.type && ` · ${appointment.type}`}
                </span>
              </div>
              {appointment.joinUrl && (
                <a href={appointment.joinUrl} className={s.btn}>
                  Join session
                </a>
              )}
              <Link
                href={appointment.href || LINKS.appointments}
                className={s.ghost}
              >
                Details
              </Link>
            </div>
          ))
        )}
      </Panel>

      <div className={s.grid}>
        <div className={s.col}>
          <Panel title="Your private journal">
            {journalEntries.length > 0 && (
              <div className={s.journalEntries}>
                {journalEntries.map((entry) => (
                  <article key={entry.id} className={s.journalEntry}>
                    <div className={s.head}>
                      <strong>{entry.title || "Personal reflection"}</strong>
                      <small><When value={entry.updatedAt} /></small>
                    </div>
                    <p>{entry.content}</p>
                  </article>
                ))}
              </div>
            )}
            <JournalForm />
          </Panel>

          <Panel
            title="Consultation history"
            href={`${LINKS.appointments}?tab=past`}
            link="All sessions"
          >
            {history.length === 0 ? (
              <p className={s.empty}>Your completed sessions will appear here.</p>
            ) : (
              <div className={s.scroll}>
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Psychologist</th>
                      <th>Status</th>
                      <th>Fee</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((item) => (
                      <tr key={item.id}>
                        <td><When value={item.startsAt} /></td>
                        <td>{item.doctorName}</td>
                        <td>{item.status}</td>
                        <td>{item.fee}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>

        <div className={s.col}>
          <Activities />

          <Panel title="Notes from your psychologist">
            {notes.length === 0 ? (
              <p className={s.empty}>
                Shared notes from your psychologist will appear here.
              </p>
            ) : (
              <div className={s.sharedNotes}>
                {notes.map((note) => (
                  <article key={note.id} className={s.sharedNote}>
                    <div className={s.head}>
                      <strong>{note.title}</strong>
                      {note.createdAt && (
                        <small><When value={note.createdAt} /></small>
                      )}
                    </div>
                    <p>{note.content}</p>
                    {note.psychologistName && (
                      <small>Shared by {note.psychologistName}</small>
                    )}
                  </article>
                ))}
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
