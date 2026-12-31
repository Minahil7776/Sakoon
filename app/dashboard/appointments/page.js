import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireClient } from "@/lib/client";
import { ICalendar } from "../icons";

export const metadata = { title: "My appointments — Sakoon" };

const TABS = [
  { key: "upcoming", label: "Upcoming" },
  { key: "past", label: "Past" },
  { key: "cancelled", label: "Cancelled" },
];

const initials = (name) =>
  name.split(" ").filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase();

function tabWhere(tab) {
  if (tab === "past") return { status: "completed" };
  if (tab === "cancelled") return { status: "cancelled" };
  return { status: { in: ["pending_payment", "pending", "scheduled", "confirmed"] } };
}

export default async function AppointmentsPage({ searchParams }) {
  const user = await requireClient();
  const params = await searchParams;
  const tab = TABS.some((item) => item.key === params?.tab) ? params.tab : "upcoming";

  const [appointments, counts] = await Promise.all([
    prisma.consultation.findMany({
      where: { clientId: user.id, ...tabWhere(tab) },
      orderBy: tab === "upcoming" ? [{ scheduledAt: "asc" }] : [{ scheduledAt: "desc" }],
      include: {
        psychologist: {
          include: {
            user: { select: { fullName: true } },
          },
        },
      },
    }),
    prisma.consultation.groupBy({
      by: ["status"],
      where: { clientId: user.id },
      _count: { _all: true },
    }),
  ]);

  const countMap = Object.fromEntries(counts.map((row) => [row.status, row._count._all]));
  const upcomingCount =
    (countMap.pending_payment || 0) + (countMap.pending || 0) + (countMap.scheduled || 0) + (countMap.confirmed || 0);
  const pastCount = countMap.completed || 0;
  const cancelledCount = countMap.cancelled || 0;

  return (
    <div className="c-appt-page">
      <header className="c-appt-head">
        <div>
          <p className="c-eyebrow">My care</p>
          <h1>Appointments</h1>
          <p>Manage your upcoming consultations and review previous sessions.</p>
        </div>
        <Link href="/dashboard/psychologists" className="c-btn solid">Book consultation</Link>
      </header>

      <section className="c-appt-summary" aria-label="Appointment summary">
        <div><ICalendar size={22} /><span><strong>{upcomingCount}</strong><small>Upcoming</small></span></div>
        <div><span className="c-summary-dot completed" /><span><strong>{pastCount}</strong><small>Completed</small></span></div>
        <div><span className="c-summary-dot cancelled" /><span><strong>{cancelledCount}</strong><small>Cancelled</small></span></div>
      </section>

      <div className="c-appt-tabs" role="tablist" aria-label="Appointment type">
        {TABS.map((item) => (
          <Link
            key={item.key}
            href={`/dashboard/appointments?tab=${item.key}`}
            role="tab"
            aria-selected={tab === item.key}
            className={tab === item.key ? "on" : ""}
          >
            {item.label}
          </Link>
        ))}
      </div>

      {appointments.length === 0 ? (
        <section className="c-appt-empty">
          <div className="c-appt-empty-icon"><ICalendar size={30} /></div>
          <h2>{tab === "upcoming" ? "No upcoming appointments" : tab === "past" ? "No past sessions" : "No cancelled appointments"}</h2>
          <p>
            {tab === "upcoming"
              ? "When you book a consultation, its date and joining details will appear here."
              : "Appointments matching this view will appear here."}
          </p>
          {tab === "upcoming" && (
            <Link href="/dashboard/psychologists" className="c-btn solid">Find a psychologist</Link>
          )}
        </section>
      ) : (
        <section className="c-appt-list" aria-label={`${tab} appointments`}>
          {appointments.map((appointment) => {
            const name = appointment.psychologist.user.fullName;
            const date = new Intl.DateTimeFormat("en-GB", {
              weekday: "short",
              day: "numeric",
              month: "short",
              year: "numeric",
              timeZone: "Asia/Karachi",
            }).format(appointment.scheduledAt);
            const time = new Intl.DateTimeFormat("en-GB", {
              hour: "numeric",
              minute: "2-digit",
              timeZone: "Asia/Karachi",
            }).format(appointment.scheduledAt);
            return (
              <article className="c-appt-card" key={appointment.id}>
                <div className="c-appt-person">
                  <span className="c-appt-avatar">
                    {appointment.psychologist.photoUrl
                      ? <img src={appointment.psychologist.photoUrl} alt="" />
                      : initials(name)}
                  </span>
                  <div>
                    <span className={`c-appt-status ${appointment.status}`}>{appointment.status.replace("_", " ")}</span>
                    <h2>{name}</h2>
                    <p>{appointment.psychologist.title || "Psychologist"} · {appointment.psychologist.sessionDuration || 45}-min consultation</p>
                  </div>
                </div>
                <div className="c-appt-time">
                  <small>Consultation</small>
                  <strong>{date}</strong>
                  <span>{time} PKT</span>
                </div>
                <details className="c-appt-details">
                  <summary className="c-btn solid">View details</summary>
                  <div className="c-appt-detail-body">
                    <div><small>Status</small><strong>{appointment.status.replace("_", " ")}</strong></div>
                    <div><small>Date</small><strong>{date}</strong></div>
                    <div><small>Time</small><strong>{time} PKT</strong></div>
                    <div><small>Session length</small><strong>{appointment.psychologist.sessionDuration || 45} minutes</strong></div>
                    <div><small>Consultation fee</small><strong>{new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", maximumFractionDigits: 0 }).format(appointment.amountPkr)}</strong></div>
                    <div><small>Recording consent</small><strong>{appointment.recordingConsent ? "Allowed" : "Not allowed"}</strong></div>
                  </div>
                </details>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
