import Link from "next/link";
import { requirePsychologist } from "@/lib/psychologist";
import { getOwnProfile, computeCompleteness, BOOKABLE_THRESHOLD } from "@/lib/profile";
import { prisma } from "@/lib/prisma";
import { Ring, SECTION_HREF } from "../ui";
import { PhotoUploader, BasicsForm, WorkExperienceForm, AboutForm, SpecializationsForm, QualificationsForm, ConsultationForm } from "./forms";
import ProfileEditor from "@/components/ProfileEditor";

export const metadata = { title: "Profile & credentials — Sakoon" };

const Section = ({ id, title, sub, complete, children }) => (
  <section id={id} className="p-panel p-section">
    <div className="p-panel-head">
      <div><h2>{title}</h2><p className="p-sub">{sub}</p></div>
      <span className={`p-section-status ${complete ? "done" : ""}`}>{complete ? "Complete" : "In progress"}</span>
    </div>
    {children}
  </section>
);

export default async function ProfilePage({ searchParams }) {
  const user = await requirePsychologist();
  const [profile, hours, params] = await Promise.all([
    getOwnProfile(user.id),
    prisma.availability.findMany({
      where: { psychologistId: user.id },
      orderBy: [{ weekday: "asc" }, { startMinute: "asc" }],
      select: { weekday: true, startMinute: true, endMinute: true },
    }),
    searchParams,
  ]);
  const c = computeCompleteness(profile);
  const left = Math.max(0, BOOKABLE_THRESHOLD - c.percent);
  const isComplete = (section) => {
    const items = c.items.filter((item) => item.section === section && item.essential);
    return items.length > 0 && items.every((item) => item.done);
  };
  const initialTab = params?.tab === "availability" ? "availability" : "profile";

  return (
    <>
      <header className="p-top">
        <div><h1>Profile &amp; credentials</h1><p>This is what clients see before they book. Each section saves on its own.</p></div>
        <Link href="/psychologist/profile/preview" className="p-btn">Preview as client</Link>
      </header>

      <ProfileEditor key={initialTab} hours={hours} sessionMinutes={profile.sessionDuration || 50} initialTab={initialTab}>
        <div className="p-editor">
          <div className="p-stack">
            <Section id="basic" title="Basics" sub="Your photo, professional title and the languages you consult in." complete={isComplete("basic")}>
              <PhotoUploader name={user.fullName} photoUrl={profile.photoUrl} />
              <BasicsForm profile={{
                title: profile.title ?? "",
                institution: profile.institution ?? "", languages: profile.languages,
              }} />
            </Section>

            <Section id="experience" title="Work experience" sub="Show clients where you’ve worked and what you’ve done." complete={isComplete("experience")}>
              <WorkExperienceForm items={profile.workExperiences.map((item) => ({
                id: item.id, title: item.title, organization: item.organization, location: item.location ?? "",
                startDate: item.startDate.toISOString().slice(0, 7),
                endDate: item.endDate?.toISOString().slice(0, 7) ?? "",
                current: item.current, description: item.description ?? "", documentPath: item.documentPath,
                hasDocument: !!item.documentPath,
              }))} />
            </Section>

            <Section id="about" title="About you" sub="Describe your approach in your own words. Clients read this first." complete={isComplete("about")}>
              <AboutForm bio={profile.bio ?? ""} />
            </Section>

            <Section id="specializations" title="Specializations" sub="Pick up to 6 areas so clients can find the right support." complete={isComplete("specializations")}>
              <SpecializationsForm
                names={profile.specializations.map((s) => s.specialization.name)}
                primary={profile.specializations.find((s) => s.isPrimary)?.specialization.name ?? ""} />
            </Section>

            <Section id="credentials" title="Qualifications & credentials" sub="Add qualifications from at least two different types for verification." complete={isComplete("credentials")}>
              <QualificationsForm items={profile.qualifications.map((q) => ({
                id: q.id, type: q.type, title: q.title, institution: q.institution, year: q.year, reference: q.reference,
                documentPath: q.documentPath,
              }))} />
            </Section>

            <Section id="consultation" title="Consultation" sub="Set your session fee and duration." complete={isComplete("consultation")}>
              <ConsultationForm fee={profile.consultationFee} duration={profile.sessionDuration} />
            </Section>
          </div>

          <aside className="p-aside">
            <div className="p-panel p-strength">
              <Ring percent={c.percent} />
              <h2>{c.percent >= 100 ? "Profile complete" : c.meetsThreshold ? "Ready to go live" : "Profile strength"}</h2>
              <p className="p-sub">
                {c.meetsThreshold
                  ? "You’ve met the minimum. Add the extras to stand out."
                  : `${left}% more to reach ${BOOKABLE_THRESHOLD}% and appear in search.`}
              </p>
              {c.missingEssential.length > 0 && (
                <ul className="p-todo">
                  {c.missingEssential.map((i) => (
                    <li key={i.key}><Link href={SECTION_HREF(i.section)}>{i.label}</Link><b>+{i.points}%</b></li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      </ProfileEditor>
    </>
  );
}
