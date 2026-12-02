
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireClient } from "@/lib/client";
import {
  visibleWhere,
  ORDER,
  CARD_SELECT,
  EMERGENCY_NUMBER,
} from "@/lib/search";
import BreathingCard from "./BreathingCard";
import { ICalendar, IArrow, ILifebuoy } from "./icons";

export const metadata = { title: "Home — Sakoon" };

const TZ = "Asia/Karachi";

const ACTIVE_STATUSES = ["pending", "scheduled", "confirmed"];

const dateLabel = (date, options) =>
  new Intl.DateTimeFormat("en-GB", {
    ...options,
    timeZone: TZ,
  }).format(date);

const feeLabel = (amount) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(amount);

const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

const durationLabel = (start, now) => {
  if (!start) return "New to Sakoon";

  const weeks = Math.floor(
    (now.getTime() - start.getTime()) / (7 * 24 * 60 * 60 * 1000)
  );

  if (weeks < 1) return "Less than a week";
  if (weeks === 1) return "1 week";

  return `${weeks} weeks`;
};

export default async function ClientHome() {
  const user = await requireClient();
  const now = new Date();

  const [
    totalPsychologists,
    instant,
    langRows,
    picks,
    upcoming,
    completed,
    counts,
    clinicalNotes,
    exercises,
    journalEntries,
    resources,
    firstCompleted,
  ] = await Promise.all([
    // Available psychologists
    prisma.psychologistProfile.count({
      where: visibleWhere,
    }),

    prisma.psychologistProfile.count({
      where: {
        ...visibleWhere,
        acceptsInstant: true,
      },
    }),

    prisma.psychologistProfile.findMany({
      where: visibleWhere,
      select: { languages: true },
      take: 500,
    }),

    // Recommended psychologists
    prisma.psychologistProfile.findMany({
      where: visibleWhere,
      orderBy: ORDER.recommended,
      take: 3,
      select: CARD_SELECT,
    }),

    // Upcoming consultations
    prisma.consultation.findMany({
      where: {
        clientId: user.id,
        status: { in: ACTIVE_STATUSES },
        scheduledAt: { gte: now },
      },
      orderBy: { scheduledAt: "asc" },
      take: 3,
      include: {
        psychologist: {
          include: {
            user: {
              select: { fullName: true },
            },
          },
        },
      },
    }),

    // Completed consultations
    prisma.consultation.findMany({
      where: {
        clientId: user.id,
        status: "completed",
      },
      orderBy: { scheduledAt: "desc" },
      take: 8,
      include: {
        psychologist: {
          include: {
            user: {
              select: { fullName: true },
            },
          },
        },
      },
    }),

    // Consultation statistics
    prisma.consultation.groupBy({
      by: ["status"],
      where: { clientId: user.id },
      _count: { _all: true },
    }),

    // Notes explicitly shared with the patient
    prisma.clinicalNote.findMany({
      where: {
        sharedWithClient: true,
        consultation: {
          clientId: user.id,
        },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: {
        consultation: {
          include: {
            psychologist: {
              include: {
                user: {
                  select: { fullName: true },
                },
              },
            },
          },
        },
      },
    }),

    // Recommended exercises
    prisma.recommendedExercise.findMany({
      where: { clientId: user.id },
      orderBy: { createdAt: "desc" },
      take: 4,
    }),

    // Private journal entries
    prisma.journalEntry.findMany({
      where: { clientId: user.id },
      orderBy: { updatedAt: "desc" },
      take: 3,
      select: {
        id: true,
        title: true,
        content: true,
        updatedAt: true,
      },
    }),

    // Published resources
    prisma.mentalHealthResource.findMany({
      where: { isPublished: true },
      orderBy: { createdAt: "desc" },
      take: 3,
    }),

    // First completed session
    prisma.consultation.findFirst({
      where: {
        clientId: user.id,
        status: "completed",
      },
      orderBy: { scheduledAt: "asc" },
      select: { scheduledAt: true },
    }),
  ]);

  const countsByStatus = Object.fromEntries(
    counts.map((row) => [row.status, row._count._all])
  );

  const completedCount = countsByStatus.completed || 0;

  const upcomingCount = ACTIVE_STATUSES.reduce(
    (sum, status) => sum + (countsByStatus[status] || 0),
    0
  );

  const languageCount = new Set(
    langRows.flatMap((row) => row.languages)
  ).size;

  const firstName = user.fullName.split(" ")[0];

  const hour = Number(
    dateLabel(now, { hour: "numeric", hour12: false })
  );

  const greeting =
    hour < 12
      ? "Good morning"
      : hour < 17
        ? "Good afternoon"
        : "Good evening";

  const today = dateLabel(now, {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const nextAppointment = upcoming[0];

  const nextDate =
    nextAppointment &&
    dateLabel(nextAppointment.scheduledAt, {
      weekday: "short",
      day: "numeric",
      month: "short",
    });

  const nextTime =
    nextAppointment &&
    dateLabel(nextAppointment.scheduledAt, {
      hour: "numeric",
      minute: "2-digit",
    });

  const stats = [
    {
      label: "Sessions completed",
      value: completedCount,
      note: "Your care journey",
    },
    {
      label: "Care duration",
      value: durationLabel(firstCompleted?.scheduledAt, now),
      note: "Since your first session",
    },
    {
      label: "Upcoming sessions",
      value: upcomingCount,
      note: "Your next steps",
    },
    {
      label: "Clinical notes",
      value: clinicalNotes.length,
      note: "Shared with you",
    },
  ];

  return (
    <div className="c-home">

      {/* Welcome */}
      <header className="c-home-welcome">
        <div>
          <p className="c-home-eyebrow">Your Sakoon care space</p>
          <h1>{greeting}, {firstName}</h1>
          <p>
            Welcome to your mental health sanctuary.
            Take things at your own pace.
          </p>
        </div>

        <span className="c-home-date">
          <ICalendar size={15} />
          {today} · PKT
        </span>
      </header>

      {/* Next appointment banner */}
      {nextAppointment && (
        <section className="c-home-next">
          <span className="c-home-next-icon">
            <ICalendar size={20} />
          </span>

          <div className="c-home-next-copy">
            <small>
              {nextAppointment.status === "pending"
                ? "Awaiting confirmation"
                : "Your next consultation"}
              {" · "}
              {nextDate} at {nextTime} PKT
            </small>

            <h2>
              Next consultation with{" "}
              {nextAppointment.psychologist.user.fullName}
            </h2>
          </div>

          <div className="c-home-next-actions">
            <Link
              href="/dashboard/appointments"
              className="c-btn ghost-light"
            >
              Appointment details
            </Link>

            <Link
              href="/dashboard/appointments"
              className="c-btn light"
            >
              My appointments
            </Link>
          </div>
        </section>
      )}

      {/* Statistics */}
      <section className="c-home-stats">
        {stats.map((stat) => (
          <article className="c-home-stat" key={stat.label}>
            <span>{stat.label}</span>
            <strong>{stat.value}</strong>
            <small>{stat.note}</small>
          </article>
        ))}
      </section>

      <div className="c-home-columns">

        <main className="c-home-main">

          {/* Upcoming consultations */}
          <section className="c-home-panel">
            <header className="c-home-panel-head">
              <div>
                <h2>Upcoming consultations</h2>
                <p>Your scheduled sessions.</p>
              </div>

              <Link
                href="/dashboard/appointments"
                className="c-home-text-link"
              >
                View calendar <IArrow size={14} />
              </Link>
            </header>

            {upcoming.length > 0 ? (
              <div className="c-home-appointments">
                {upcoming.map((appointment) => {
                  const name =
                    appointment.psychologist.user.fullName;

                  const date = dateLabel(
                    appointment.scheduledAt,
                    {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    }
                  );

                  const time = dateLabel(
                    appointment.scheduledAt,
                    {
                      hour: "numeric",
                      minute: "2-digit",
                    }
                  );

                  return (
                    <article
                      className="c-home-appointment"
                      key={appointment.id}
                    >
                      <div className="c-home-appointment-top">
                        <div className="c-home-provider">
                          <span className="c-home-provider-avatar">
                            {initials(name)}
                          </span>

                          <div>
                            <strong>{name}</strong>
                            <small>
                              {appointment.psychologist.title ||
                                "Psychologist"}
                              {" · "}
                              {appointment.psychologist.sessionDuration ||
                                45}
                              -min video session
                            </small>
                          </div>
                        </div>

                        <span
                          className={`c-home-state ${appointment.status}`}
                        >
                          {appointment.status === "pending"
                            ? "Awaiting confirmation"
                            : appointment.status}
                        </span>
                      </div>

                      <div className="c-home-appointment-bottom">
                        <span>
                          <small>Date</small>
                          <strong>{date}</strong>
                        </span>

                        <span>
                          <small>Time</small>
                          <strong>{time} PKT</strong>
                        </span>

                        <Link
                          href="/dashboard/appointments"
                          className="c-btn"
                        >
                          View details
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="c-home-empty">
                <p>You don't have any upcoming consultations.</p>
                <Link
                  href="/dashboard/psychologists"
                  className="c-btn solid"
                >
                  Find a psychologist
                </Link>
              </div>
            )}
          </section>

          {/* Clinical notes */}
          <section className="c-home-panel">
            <header className="c-home-panel-head">
              <div>
                <h2>Clinical sanctuary notes & exercises</h2>
                <p>Resources shared during your care journey.</p>
              </div>
            </header>

            <div className="c-home-notes">

              {clinicalNotes.length > 0 ? (
                clinicalNotes.map((note) => (
                  <article
                    className="c-home-note"
                    key={note.id}
                  >
                    <div className="c-home-note-meta">
                      <span>Clinical note</span>
                      <small>
                        {dateLabel(note.createdAt, {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </small>
                    </div>

                    <h3>{note.title}</h3>
                    <p>{note.content}</p>

                    <small>
                      Shared by{" "}
                      {note.consultation.psychologist.user.fullName}
                    </small>
                  </article>
                ))
              ) : (
                <p className="c-home-muted">
                  Your psychologist's shared notes will appear here.
                </p>
              )}

              {exercises.length > 0 && (
                <>
                  <h3 className="c-home-subheading">
                    Recommended exercises
                  </h3>

                  {exercises.map((exercise) => (
                    <article
                      className="c-home-exercise"
                      key={exercise.id}
                    >
                      <h3>{exercise.title}</h3>
                      <p>{exercise.description}</p>

                      {exercise.instructions && (
                        <details>
                          <summary>View instructions</summary>
                          <p>{exercise.instructions}</p>
                        </details>
                      )}
                    </article>
                  ))}
                </>
              )}
            </div>
          </section>

          {/* Personal journal */}
          <section className="c-home-panel">
            <header className="c-home-panel-head">
              <div>
                <h2>Your personal journal</h2>
                <p>A private space for your thoughts and reflections.</p>
              </div>

              <Link
                href="/dashboard/journal"
                className="c-home-text-link"
              >
                View journal <IArrow size={14} />
              </Link>
            </header>

            {journalEntries.length > 0 ? (
              <div className="c-home-journal-list">
                {journalEntries.map((entry) => (
                  <article
                    className="c-home-journal-entry"
                    key={entry.id}
                  >
                    <strong>{entry.title || "Personal reflection"}</strong>

                    <p>
                      {entry.content.length > 180
                        ? `${entry.content.slice(0, 180)}...`
                        : entry.content}
                    </p>

                    <small>
                      Last updated{" "}
                      {dateLabel(entry.updatedAt, {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </small>
                  </article>
                ))}
              </div>
            ) : (
              <p className="c-home-muted">
                Your journal is waiting for your first reflection.
              </p>
            )}
          </section>

          {/* Consultation history */}
          <section className="c-home-panel">
            <header className="c-home-panel-head">
              <div>
                <h2>Consultation history</h2>
                <p>Your previous sessions.</p>
              </div>

              <Link
                href="/dashboard/appointments?tab=past"
                className="c-home-text-link"
              >
                All sessions <IArrow size={14} />
              </Link>
            </header>

            {completed.length > 0 ? (
              <div className="c-home-history-wrap">
                <table className="c-home-history">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Psychologist</th>
                      <th>Status</th>
                      <th>Fee</th>
                    </tr>
                  </thead>

                  <tbody>
                    {completed.map((appointment) => (
                      <tr key={appointment.id}>
                        <td>
                          {dateLabel(appointment.scheduledAt, {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>

                        <td>
                          {appointment.psychologist.user.fullName}
                        </td>

                        <td>
                          <span className="c-home-state completed">
                            Completed
                          </span>
                        </td>

                        <td>{feeLabel(appointment.amountPkr)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="c-home-muted">
                Your completed consultations will appear here.
              </p>
            )}
          </section>

          {/* Psychologist recommendations */}
          <section className="c-home-panel">
            <header className="c-home-panel-head">
              <div>
                <h2>Psychologists to start with</h2>
                <p>Verified professionals ready to support you.</p>
              </div>

              <Link
                href="/dashboard/psychologists"
                className="c-home-text-link"
              >
                Find a psychologist <IArrow size={14} />
              </Link>
            </header>

            {picks.length > 0 ? (
              <div className="c-home-recommendations">
                {picks.map((psychologist) => (
                  <Link
                    href={`/dashboard/psychologists/${psychologist.userId}`}
                    className="c-home-recommendation"
                    key={psychologist.userId}
                  >
                    <span className="c-home-provider-avatar">
                      {psychologist.photoUrl ? (
                        <img
                          src={psychologist.photoUrl}
                          alt=""
                        />
                      ) : (
                        initials(psychologist.user.fullName)
                      )}
                    </span>

                    <span className="c-home-recommendation-copy">
                      <strong>
                        {psychologist.user.fullName}
                      </strong>

                      <small>
                        {[
                          psychologist.title,
                          psychologist.institution,
                        ]
                          .filter(Boolean)
                          .join(" · ") || "Verified psychologist"}
                      </small>
                    </span>

                    <span className="c-home-recommendation-link">
                      View profile <IArrow size={14} />
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="c-home-muted">
                Psychologists are joining Sakoon soon.
              </p>
            )}
          </section>
        </main>

        {/* RIGHT SIDEBAR */}
        <aside className="c-home-aside">

          {/* Primary psychologist */}
          {nextAppointment && (
            <section className="c-home-panel c-home-psych">
              <p className="c-home-eyebrow">
                Your primary care psychologist
              </p>

              <div className="c-home-provider">
                <span className="c-home-provider-avatar">
                  {initials(
                    nextAppointment.psychologist.user.fullName
                  )}
                </span>

                <div>
                  <strong>
                    {nextAppointment.psychologist.user.fullName}
                  </strong>
                  <small>
                    {nextAppointment.psychologist.title ||
                      "Psychologist"}
                  </small>
                </div>
              </div>

              <div className="c-home-psych-meta">
                <span>Session length</span>
                <strong>
                  {nextAppointment.psychologist.sessionDuration || 45}
                  {" "}minutes
                </strong>
              </div>

              <div className="c-home-psych-meta">
                <span>Consultation fee</span>
                <strong>
                  {feeLabel(nextAppointment.amountPkr)}
                </strong>
              </div>

              <Link
                href="/dashboard/appointments"
                className="c-btn solid"
              >
                Appointment details
              </Link>
            </section>
          )}

          {/* Breathing exercises */}
          <BreathingCard />

          {/* Emergency support */}
         

          {/* Recommended exercises */}
          <section className="c-home-panel">
            <header className="c-home-panel-head">
              <div>
                <h2>Grounding & Relief</h2>
                <p>Small steps toward calmness.</p>
              </div>
            </header>

            <div className="c-home-grounding">
              <h3>Take a mindful moment</h3>
              <p>
                Give yourself a few minutes to slow down,
                breathe and reconnect with the present.
              </p>

              <Link href="/dashboard/exercises">
                Explore exercises <IArrow size={14} />
              </Link>
            </div>
          </section>

          {/* Curated resources */}
          <section className="c-home-panel">
            <header className="c-home-panel-head">
              <div>
                <h2>Curated for you</h2>
                <p>Mental wellness resources.</p>
              </div>
            </header>

            {resources.length > 0 ? (
              <div className="c-home-resources">
                {resources.map((resource) => (
                  <article
                    className="c-home-resource"
                    key={resource.id}
                  >
                    <small>{resource.category}</small>
                    <h3>{resource.title}</h3>
                    <p>{resource.description}</p>

                    {resource.resourceUrl && (
                      <a
                        href={resource.resourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Read more <IArrow size={13} />
                      </a>
                    )}
                  </article>
                ))}
              </div>
            ) : (
              <p className="c-home-muted">
                New wellness resources will appear here.
              </p>
            )}
          </section>

          {/* Browse concerns */}
          <section className="c-home-panel">
            <header className="c-home-panel-head">
              <div>
                <h2>Browse by concern</h2>
                <p>Explore the support you need.</p>
              </div>
            </header>

            <div className="c-pills">
              {[
                "Anxiety",
                "Depression",
                "Stress management",
                "Relationship & marriage",
                "Trauma & PTSD",
                "Sleep & insomnia",
              ].map((concern) => (
                <Link
                  key={concern}
                  href={`/dashboard/psychologists?spec=${encodeURIComponent(concern)}`}
                >
                  {concern}
                </Link>
              ))}
            </div>

            {instant > 0 && (
              <Link
                href="/dashboard/psychologists?avail=1"
                className="c-home-instant"
              >
                {instant} psychologists available now
              </Link>
            )}

            <p className="c-home-muted">
              {totalPsychologists} verified psychologists ·{" "}
              {languageCount} languages available
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
