import Link from "next/link";
import s from "./psych.module.css";
import Charts from "./Charts";
import PsychNav from "../app/psychologist/PsychNav";
import { Avatar, STATUS } from "../app/psychologist/ui";
import { ILogout } from "../app/psychologist/icons";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const format = (value, options) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", ...options }).format(new Date(value));
const when = (value) => format(value, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });
const clock = (minutes) => `${((Math.floor(minutes / 60) + 11) % 12) + 1}:${String(minutes % 60).padStart(2, "0")} ${minutes < 720 ? "AM" : "PM"}`;

export function PsychShell({ user, profile, active, logoutButton, children }) {
  const status = STATUS[profile.verificationStatus];
  const license = profile.qualifications.find((qualification) => qualification.type === "license");

  return (
    <div className="p-shell">
      <aside className="p-side">
        <Link href="/psychologist" className="p-brand">
          <img className="p-logo" src="/sakoon_logo.jfif" alt="Sakoon" />
          Sakoon
        </Link>
        <Link href="/psychologist/profile" className="p-me-link">
          <div className="p-me">
            <Avatar name={user.fullName} url={profile.photoUrl} />
            <div><strong>{user.fullName}</strong><span>{profile.title ?? "Psychologist"}</span></div>
          </div>
        </Link>
        <PsychNav active={active} />
        <div className={`p-verify ${status.tone}`}>
          <strong>{status.title}</strong>
          {license?.reference && <span>Lic. {license.reference}</span>}
          {logoutButton ?? (
            <form action="/api/auth/logout" method="post">
              <button className="p-link"><ILogout size={15} /> Sign out</button>
            </form>
          )}
        </div>
      </aside>
      <main className="p-main">{children}</main>
    </div>
  );
}

export default function Overview({
  user,
  live,
  verified,
  strength,
  nextTip,
  requests = [],
  upcoming = [],
  hours = [],
  completed,
  respondAction,
  instantToggle,
  attention,
  chartData,
}) {
  const hour = Number(format(new Date(), { hour: "numeric", hourCycle: "h23" }));
  const [next, ...later] = upcoming;

  return (
    <div className={s.dashboard}>
      <header className={s.head}>
        <div>
          <h1>Good {hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening"}, {user.name}</h1>
          <p>{format(new Date(), { weekday: "long", day: "numeric", month: "long" })} · Pakistan time</p>
        </div>
        <div className={s.actions}>
          {instantToggle}
          <Link href="/psychologist/profile/preview" className={s.ghost}>Preview profile</Link>
        </div>
      </header>

      <p className={`${s.status} ${live ? "" : s.warn}`}>
        <strong>{live ? "Clients can find and book you" : verified ? "You are not visible to clients yet" : "Verification is pending"}</strong>
        {nextTip && <Link href="/psychologist/profile">Profile {strength}% complete. Next: {nextTip}</Link>}
      </p>

      <section className={s.next}>
        <h2>Next session</h2>
        {next ? (
          <div className={s.row}>
            <div><strong>{next.clientName}</strong><span>{when(next.startsAt)} · {next.type}</span></div>
            {next.joinUrl && <a href={next.joinUrl} className={s.light}>Join session</a>}
          </div>
        ) : <p>No confirmed sessions yet. New bookings will show here.</p>}
      </section>

      <Charts data={chartData} hours={hours} />

      <div className={s.grid}>
        <div>
          {attention && (
            <section className={s.panel}>
              <h2>Needs your attention</h2>
              <strong>{attention.title}</strong>
              <p>{attention.message}</p>
              {attention.action}
              {attention.secondaryAction}
            </section>
          )}
          {requests.length > 0 && (
            <section className={s.panel}>
              <h2>Waiting for your reply ({requests.length})</h2>
              {requests.map((request) => (
                <form key={request.id} action={respondAction} className={s.row}>
                  <div><strong>{request.clientName}</strong><span>{when(request.startsAt)} · {request.type}</span></div>
                  <input type="hidden" name="id" value={request.id} />
                  <button name="decision" value="accept" className={s.btn}>Accept</button>
                  <button name="decision" value="decline" className={s.ghost}>Decline</button>
                </form>
              ))}
            </section>
          )}
          <section className={s.panel}>
            <div className={s.row}><h2>Coming up</h2><Link href="/psychologist/appointments">All appointments</Link></div>
            {later.length === 0 && <p>Nothing else is scheduled.</p>}
            {later.slice(0, 5).map((appointment) => (
              <div key={appointment.id} className={s.row}>
                <div><strong>{appointment.clientName}</strong><span>{when(appointment.startsAt)} · {appointment.type}</span></div>
              </div>
            ))}
            {completed > 0 && <small>Sessions completed: {completed}</small>}
          </section>
        </div>
        <section className={s.panel}>
          <div className={s.row}><h2>My weekly hours</h2><Link href="/psychologist/profile?tab=availability">Edit</Link></div>
          {hours.length === 0 && <p>Add your hours so clients can book you.</p>}
          {DAYS.map((day, weekday) => {
            const ranges = hours.filter((entry) => entry.weekday === weekday);
            return ranges.length > 0 && (
              <div key={day} className={s.row}>
                <div><strong>{day}</strong><span>{ranges.map((entry) => `${clock(entry.startMinute)} to ${clock(entry.endMinute)}`).join(", ")}</span></div>
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}
