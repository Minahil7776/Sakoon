import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { fmtDate, label } from "@/lib/format";
import { BOOKABLE_THRESHOLD } from "@/lib/profile";
import { Badge, Empty } from "../ui";
import ReviewActions from "./ReviewActions";

export const metadata = { title: "Verifications — Sakoon Admin" };
const TABS = ["pending", "additional_info_required", "approved", "rejected"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export default async function Verifications({ searchParams }) {
  await requireAdmin();
  const sp = await searchParams;
  const tab = TABS.includes(sp.status) ? sp.status : "pending";
  const selectedUserId = typeof sp.userId === "string" && UUID.test(sp.userId) ? sp.userId : null;

  const [counts, items, pendingCount] = await Promise.all([
    prisma.psychologistProfile.groupBy({ by: ["verificationStatus"], _count: true }),
    prisma.psychologistProfile.findMany({
      where: {
        verificationStatus: tab,
        ...(tab === "pending" ? { profileStrength: { gte: BOOKABLE_THRESHOLD } } : {}),
        ...(selectedUserId ? { userId: selectedUserId } : {}),
      },
      orderBy: { user: { createdAt: "asc" } },
      take: 50,
      select: {
        reviewNote: true, reviewedAt: true, updatedAt: true, profileStrength: true, title: true, bio: true,
        institution: true, languages: true, photoUrl: true, consultationFee: true,
        sessionDuration: true, acceptsInstant: true,
        user: { select: { id: true, fullName: true, email: true, phone: true, createdAt: true, status: true } },
        specializations: {
          select: { isPrimary: true, specialization: { select: { name: true } } },
          orderBy: [{ isPrimary: "desc" }],
        },
        qualifications: {
          select: { id: true, type: true, title: true, institution: true, year: true, reference: true, documentPath: true },
          orderBy: [{ year: { sort: "desc", nulls: "last" } }, { createdAt: "asc" }],
        },
        workExperiences: {
          select: {
            id: true, title: true, organization: true, location: true, startDate: true,
            endDate: true, current: true, description: true, documentPath: true,
          },
          orderBy: [{ startDate: "desc" }, { createdAt: "desc" }],
        },
      },
    }),
    prisma.psychologistProfile.count({
      where: { verificationStatus: "pending", profileStrength: { gte: BOOKABLE_THRESHOLD } },
    }),
  ]);
  const n = Object.fromEntries(counts.map((c) => [c.verificationStatus, c._count]));
  n.pending = pendingCount;

  return (
    <>
      <header className="a-head"><h1>Verifications</h1><p>Applications enter the review queue once the psychologist completes at least {BOOKABLE_THRESHOLD}% of their profile. Only approved psychologists appear in search and can take paid bookings.</p></header>

      <div className="a-tabs" role="tablist">
        {TABS.map((t) => (
          <Link key={t} href={`/admin/verifications?status=${t}`} role="tab" aria-selected={t === tab} className={t === tab ? "on" : ""}>
            {label(t)} <span>{n[t] ?? 0}</span>
          </Link>
        ))}
      </div>

      {selectedUserId && (
        <p className="a-selected-applicant">
          Showing the selected application. <Link href={`/admin/verifications?status=${tab}`}>Back to all {label(tab).toLowerCase()} applications</Link>
        </p>
      )}

      {items.length === 0 ? <Empty>No applications in “{label(tab)}”.</Empty> : (
        <div className="a-cards">
          {items.map((profile) => {
            const { user, reviewNote, reviewedAt } = profile;
            return (
              <article key={user.id} className="a-card">
                <div className="a-card-top">
                  <div>
                    <h2>{user.fullName}</h2>
                    <p>{user.email}{user.phone ? ` · ${user.phone}` : ""}</p>
                  </div>
                  <Badge value={tab} />
                </div>
                <dl>
                  <div><dt>Account created</dt><dd>{fmtDate(user.createdAt)}</dd></div>
                  <div><dt>Profile updated</dt><dd>{fmtDate(profile.updatedAt)}</dd></div>
                  <div><dt>Account</dt><dd><Badge value={user.status} /></dd></div>
                  {reviewedAt && <div><dt>Last reviewed</dt><dd>{fmtDate(reviewedAt)}</dd></div>}
                </dl>
                {reviewNote && <p className="a-quote">Message sent: {reviewNote}</p>}
                <details className="a-profile-details" open>
                  <summary>Profile details · {profile.profileStrength}% complete</summary>
                  <div className="a-profile-content">
                    {profile.photoUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <a href={profile.photoUrl} target="_blank" rel="noreferrer">
                        <img className="a-profile-photo" src={profile.photoUrl} alt={`${user.fullName}'s profile`} />
                      </a>
                    )}
                    <dl>
                      <div><dt>Professional title</dt><dd>{profile.title || "—"}</dd></div>
                      <div><dt>Institution</dt><dd>{profile.institution || "—"}</dd></div>
                      <div><dt>Languages</dt><dd>{profile.languages.length ? profile.languages.join(", ") : "—"}</dd></div>
                      <div><dt>Consultation fee</dt><dd>{profile.consultationFee ? `PKR ${profile.consultationFee}` : "—"}</dd></div>
                      <div><dt>Session length</dt><dd>{profile.sessionDuration ? `${profile.sessionDuration} minutes` : "—"}</dd></div>
                      <div><dt>Instant calls</dt><dd>{profile.acceptsInstant ? "Enabled" : "Disabled"}</dd></div>
                    </dl>
                    <section>
                      <h3>About</h3>
                      <p className="a-profile-bio">{profile.bio || "Not provided."}</p>
                    </section>
                    <section>
                      <h3>Specializations</h3>
                      {profile.specializations.length ? (
                        <ul>{profile.specializations.map((item) => (
                          <li key={item.specialization.name}>
                            {item.specialization.name}{item.isPrimary ? " (primary)" : ""}
                          </li>
                        ))}</ul>
                      ) : <p>None provided.</p>}
                    </section>
                    <section>
                      <h3>Qualifications &amp; credentials</h3>
                      {profile.qualifications.length ? (
                        <ul>{profile.qualifications.map((item, index) => (
                          <li key={`${item.type}-${item.title}-${index}`}>
                            <strong>{label(item.type)}:</strong> {item.title} — {item.institution}
                            {item.year ? `, ${item.year}` : ""}
                            {item.reference ? ` · Reference: ${item.reference}` : ""}
                            {item.documentPath && (
                              <> · <a href={`/api/admin/qualifications/${item.id}/document`} target="_blank" rel="noreferrer">View supporting document</a></>
                            )}
                          </li>
                        ))}</ul>
                      ) : <p>None provided.</p>}
                    </section>
                    <section>
                      <h3>Work experience</h3>
                      {profile.workExperiences.length ? (
                        <ul>{profile.workExperiences.map((item) => (
                          <li key={item.id}>
                            <strong>{item.title}</strong> — {item.organization}
                            {item.location ? ` · ${item.location}` : ""}
                            <br />
                            {fmtDate(item.startDate)} – {item.current ? "Present" : item.endDate ? fmtDate(item.endDate) : "—"}
                            {item.description && <p>{item.description}</p>}
                            {item.documentPath && (
                              <a href={`/api/admin/work-experiences/${item.id}/document`} target="_blank" rel="noreferrer">
                                View supporting document
                              </a>
                            )}
                          </li>
                        ))}</ul>
                      ) : <p>None provided.</p>}
                    </section>
                  </div>
                </details>
                <ReviewActions userId={user.id} name={user.fullName} current={tab} />
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
