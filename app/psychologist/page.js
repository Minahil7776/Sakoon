import Link from "next/link";
import { requirePsychologist } from "@/lib/psychologist";
import { getOwnProfile, computeCompleteness, visibilityOf, BOOKABLE_THRESHOLD } from "@/lib/profile";
import { prisma } from "@/lib/prisma";
import { InstantToggle, ResubmitButton } from "./controls";
import { Avatar, Meter, STATUS, SECTION_HREF } from "./ui";
import { IArrow, ICalendar, ICheck } from "./icons";

export const metadata = { title: "Overview — Sakoon" };

const TZ = "Asia/Karachi";
const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: TZ });
const TIME_FORMAT = new Intl.DateTimeFormat("en-GB", { timeStyle: "short", timeZone: TZ });

export default async function Overview() {
  const user = await requirePsychologist({ allowInactive: true });
  const [profile, pendingRequests] = await Promise.all([
    getOwnProfile(user.id),
    prisma.consultation.count({
      where: { psychologistId: user.id, status: "pending" },
    }),
  ]);
  const c = computeCompleteness(profile);
  const vis = visibilityOf(profile, c.percent);
  const st = STATUS[profile.verificationStatus];
  const next = c.missingEssential[0] ?? c.missingOptional[0];
  const needsReview = ["rejected", "additional_info_required"].includes(profile.verificationStatus);
  const canAcceptBookings = vis.visible;
  const now = new Date();
  const [upcoming, completedConsultations] = await Promise.all([
    user.status === "active"
      ? prisma.consultation.findMany({
          where: {
            psychologistId: user.id,
            status: { in: ["confirmed", "scheduled"] },
            scheduledAt: { gte: now },
          },
          include: { client: { include: { user: { select: { fullName: true } } } } },
          orderBy: { scheduledAt: "asc" },
          take: 3,
        })
      : Promise.resolve([]),
    profile.verificationStatus === "approved"
      ? prisma.consultation.count({
          where: { psychologistId: user.id, status: "completed" },
        })
      : Promise.resolve(0),
  ]);

  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: TZ }).format(now));
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const today = new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeZone: TZ }).format(now);
  const groups = [
    ["Essentials — needed to go live", c.items.filter((i) => i.essential)],
    ["Extras — help you stand out", c.items.filter((i) => !i.essential)],
  ];
  const accountMessage = user.status === "suspended"
    ? "Your account is suspended. Booking and availability actions are paused. Contact Sakoon support if you think this is a mistake."
    : user.status === "deactivated"
      ? "Your account is deactivated. Booking and availability actions are unavailable. Contact Sakoon support for next steps."
      : "";

  return (
    <>
      <header className="p-top">
        <div>
          <h1>{greeting}, {user.fullName.split(" ")[0]}</h1>
          <p>{today} · PKT (GMT+5)</p>
        </div>
        {canAcceptBookings ? (
          <InstantToggle enabled={profile.acceptsInstant} />
        ) : (
          <div className="p-availability">
            <strong>Availability</strong>
            <span>
              {user.status !== "active"
                ? "Unavailable while your account is inactive."
                : profile.verificationStatus !== "approved"
                  ? "Available after your profile is verified."
                  : `Reach ${BOOKABLE_THRESHOLD}% profile strength to accept bookings.`}
            </span>
          </div>
        )}
      </header>

      {accountMessage && <div id="account-status" className="p-banner warn"><strong>{user.status === "suspended" ? "Account suspended" : "Account deactivated"}.</strong> {accountMessage}</div>}

      <section className="p-kpis">
        <div className="p-kpi">
          <span>Profile strength</span>
          <strong>{c.percent}%</strong>
          <small>{c.missingEssential.length ? "Essential sections incomplete" : "All essentials complete"}</small>
        </div>
        <div className="p-kpi">
          <span>Verification</span>
          <strong className="sm"><i className={`dot ${st.tone}`} />{st.short}</strong>
          <small>
            {profile.verificationStatus === "approved"
              ? "Credentials verified"
              : profile.verificationStatus === "pending" && c.percent < BOOKABLE_THRESHOLD
                ? `Complete your profile to reach ${BOOKABLE_THRESHOLD}%`
                : profile.verificationStatus === "pending" ? "Submitted for review" : "Reviewed by our team"}
          </small>
        </div>
        <div className="p-kpi">
          <span>Visible to clients</span>
          <strong className="sm"><i className={`dot ${vis.visible ? "ok" : "warn"}`} />{vis.visible ? "Live" : "Hidden"}</strong>
          <small>{vis.reason}</small>
        </div>
        <Link href={next ? SECTION_HREF(next.section) : "/psychologist/profile/preview"} className="p-kpi dark">
          <span>{c.missingEssential.length ? "Next step" : next ? "Make it stand out" : "Profile complete"}</span>
          <strong className="sm">{next ? next.label : "See how clients view you"}</strong>
          <small>{next ? `+${next.points}% →` : "Preview →"}</small>
        </Link>
      </section>

      <div className="p-cols">
        <section className="p-panel">
          <div className="p-panel-head">
            <div><h2>Profile checklist</h2><p className="p-sub">Reach {BOOKABLE_THRESHOLD}% and get verified to appear in search. 100% means a complete profile.</p></div>
            <Link href="/psychologist/profile" className="p-btn">Edit profile</Link>
          </div>
          <Meter percent={c.percent} />
          {groups.map(([title, items]) => (
            <div key={title} className="p-group">
              <h3>{title}</h3>
              <ul className="p-check">
                {items.map((i) => (
                  <li key={i.key} className={i.done ? "done" : ""}>
                    <i aria-hidden="true">{i.done && <ICheck size={13} />}</i>
                    <Link href={SECTION_HREF(i.section)} aria-label={`${i.label}${i.done ? ", completed" : ", incomplete"}`}>
                      {i.label}
                    </Link>
                    <b>+{i.points}%</b>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <div className="p-stack">
          <section className="p-panel p-request-panel">
            <div className="p-panel-head">
              <div>
                <h2>Appointment requests</h2>
                <p className="p-sub">
                  {pendingRequests
                    ? canAcceptBookings
                      ? `${pendingRequests} client request${pendingRequests === 1 ? "" : "s"} need your attention.`
                      : `${pendingRequests} pending request${pendingRequests === 1 ? "" : "s"}. Booking actions are unavailable until your account and profile are eligible.`
                    : canAcceptBookings
                      ? "New client bookings will appear here for your review."
                      : "New requests are available after your profile is verified and visible."}
                </p>
              </div>
              <strong className="p-request-count" aria-label={`${pendingRequests} pending requests`}>
                {pendingRequests}
              </strong>
            </div>
            {canAcceptBookings && (
              <Link href="/psychologist/appointments" className="p-btn">Open appointments <IArrow size={15} /></Link>
            )}
          </section>

          <section className="p-panel">
            <div className="p-panel-head">
              <div>
                <h2>Upcoming appointments</h2>
                <p className="p-sub">
                  Your next confirmed consultations.
                  {profile.verificationStatus === "approved" ? ` ${completedConsultations} completed overall.` : ""}
                </p>
              </div>
            </div>
            {user.status !== "active" ? (
              <p className="p-empty">Appointments are unavailable while your account is {user.status}.</p>
            ) : upcoming.length ? (
              <>
                <div className="p-upcoming-list">
                  {upcoming.map((appointment) => {
                    const clientName = appointment.client.user.fullName;
                    return (
                      <article key={appointment.id} className="p-upcoming-item">
                        <div className="p-upcoming-person">
                          <Avatar name={clientName} size={40} />
                          <div><strong>{clientName}</strong><span>Video consultation</span></div>
                        </div>
                        <time className="p-upcoming-time" dateTime={appointment.scheduledAt.toISOString()}>
                          <strong>{DATE_FORMAT.format(appointment.scheduledAt)}</strong>
                          <span>{TIME_FORMAT.format(appointment.scheduledAt)} PKT</span>
                        </time>
                      </article>
                    );
                  })}
                </div>
                {canAcceptBookings && <Link href="/psychologist/appointments" className="p-btn">View all appointments <IArrow size={15} /></Link>}
              </>
            ) : (
              <div className="p-empty">
                <div className="pa-empty-icon"><ICalendar size={24} /></div>
                <p>No upcoming appointments yet. Confirmed consultations will appear here.</p>
              </div>
            )}
          </section>

          <section className="p-panel">
            <div className="p-panel-head"><h2>Needs your attention</h2></div>
            {user.status !== "active" ? (
              <div className="p-note bad">
                <strong>{user.status === "suspended" ? "Account suspended" : "Account deactivated"}</strong>
                <p>{accountMessage}</p>
              </div>
            ) : needsReview ? (
              <div className={`p-note ${st.tone}`}>
                <strong>{st.title}</strong>
                <p>{profile.reviewNote ?? st.text}</p>
                <Link href="/psychologist/profile" className="p-btn">Review and update profile</Link>
                {c.meetsThreshold
                  ? <ResubmitButton />
                  : <Link href={SECTION_HREF(c.missingEssential[0]?.section ?? "basic")} className="p-btn">Complete requirements to resubmit</Link>}
                <Link href="/psychologist/profile/preview" className="p-btn">Preview profile</Link>
              </div>
            ) : profile.verificationStatus === "pending" && c.meetsThreshold ? (
              <div className="p-note warn">
                <strong>Pending verification</strong>
                <p>Your essential details are complete and your profile is in our review queue. We’ll update you here when the review is complete.</p>
              </div>
            ) : profile.verificationStatus === "pending" ? (
              <div className="p-note">
                <strong>Complete your profile for verification</strong>
                <p>Your checklist shows which essential sections remain before your profile can enter review.</p>
                <Link href={SECTION_HREF(c.missingEssential[0]?.section ?? "basic")} className="p-btn">Continue profile <IArrow size={15} /></Link>
              </div>
            ) : !vis.visible ? (
              <div className="p-note warn">
                <strong>Your profile is not visible to clients yet</strong>
                <p>{vis.reason}</p>
                <Link href={SECTION_HREF(c.missingEssential[0]?.section ?? "basic")} className="p-btn">Update profile <IArrow size={15} /></Link>
              </div>
            ) : (
              <p className="p-empty">You’re verified and visible to clients. Nothing needs your attention.</p>
            )}
          </section>

          <section className="p-panel">
            <div className="p-panel-head"><h2>How clients see you</h2></div>
            <p className="p-sub">Preview your public profile exactly as a client would.</p>
            <Link href="/psychologist/profile/preview" className="p-btn">Open preview <IArrow size={15} /></Link>
          </section>
        </div>
      </div>
    </>
  );
}
