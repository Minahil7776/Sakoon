import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireClient } from "@/lib/client";
import { visibleWhere, ORDER, CARD_SELECT, EMERGENCY_NUMBER } from "@/lib/search";
import PsychologistCard from "@/components/PsychologistCard";
import BreathingCard from "./BreathingCard";
import { ICalendar, IArrow, ISearch, ILifebuoy, IBolt } from "./icons";

export const metadata = { title: "Home — Sakoon" };
const TZ = "Asia/Karachi";
const CONCERNS = ["Anxiety", "Depression", "Stress management", "Relationship & marriage", "Trauma & PTSD", "Sleep & insomnia"];

export default async function ClientHome() {
  const user = await requireClient();

  const [total, instant, concerns, langRows, picks] = await Promise.all([
    prisma.psychologistProfile.count({ where: visibleWhere }),
    prisma.psychologistProfile.count({ where: { ...visibleWhere, acceptsInstant: true } }),
    prisma.specialization.count({ where: { psychologists: { some: { psychologist: visibleWhere } } } }),
    prisma.psychologistProfile.findMany({ where: visibleWhere, select: { languages: true }, take: 500 }),
    prisma.psychologistProfile.findMany({ where: visibleWhere, orderBy: ORDER.recommended, take: 3, select: CARD_SELECT }),
  ]);
  const languages = new Set(langRows.flatMap((r) => r.languages)).size;

  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: TZ }).format(new Date()));
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const today = new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeZone: TZ }).format(new Date());

  const stats = [
    { label: "Verified psychologists", value: total },
    { label: "Available right now", value: instant },
    { label: "Concerns covered", value: concerns },
    { label: "Languages spoken", value: languages },
  ];

  return (
    <>
      <section className="c-hero">
        <div className="c-hero-copy">
          <p className="c-eyebrow">{today} · PKT</p>
          <h1>{greeting}, {user.fullName.split(" ")[0]}</h1>
          <p>You don’t have to work it all out alone. When you’re ready, we’ll help you find someone to talk to.</p>
          <div className="c-hero-actions">
            <Link href="/dashboard/psychologists" className="c-btn light"><ISearch size={17} /> Find a psychologist</Link>
            {instant > 0 && (
              <Link href="/dashboard/psychologists?avail=1" className="c-btn ghost-light"><IBolt size={16} /> {instant} available now</Link>
            )}
          </div>
        </div>
        <div className="c-hero-card">
          <span className="c-chip-label">Next consultation</span>
          <ICalendar size={26} />
          <strong>Nothing booked yet</strong>
          <p>Your upcoming sessions will appear here once you book.</p>
        </div>
        <div className="c-hero-orb" aria-hidden="true" />
      </section>

      <section className="c-tiles" aria-label="Platform at a glance">
        {stats.map((s) => (
          <div key={s.label} className="c-tile"><strong>{s.value}</strong><span>{s.label}</span></div>
        ))}
      </section>

      <div className="c-cols">
        <div className="c-stack">
          <section className="c-panel">
            <div className="c-panel-head">
              <div><h2>Psychologists to start with</h2><p className="c-sub">Verified, experienced and ready to help.</p></div>
              <Link href="/dashboard/psychologists" className="c-more">See all <IArrow size={15} /></Link>
            </div>
            {picks.length === 0 ? (
              <p className="c-empty">Psychologists are joining soon. Please check back shortly.</p>
            ) : (
              <div className="c-grid one">{picks.map((p) => <PsychologistCard key={p.userId} p={p} />)}</div>
            )}
          </section>

          <section className="c-panel">
            <div className="c-panel-head"><h2>Upcoming consultations</h2></div>
            <div className="c-emptybox">
              <ICalendar size={28} />
              <strong>No sessions scheduled</strong>
              <p>Book a first session and it will show up here with everything you need.</p>
              <Link href="/dashboard/psychologists" className="c-btn solid">Find a psychologist</Link>
            </div>
          </section>
        </div>

        <div className="c-stack">
          <BreathingCard />

          <section className="c-panel">
            <h2>Browse by concern</h2>
            <div className="c-pills">
              {CONCERNS.map((c) => (
                <Link key={c} href={`/dashboard/psychologists?spec=${encodeURIComponent(c)}`}>{c}</Link>
              ))}
            </div>
          </section>

          <section className="c-panel c-crisis">
            <div className="c-crisis-ic"><ILifebuoy size={20} /></div>
            <div>
              <h2>Need help right now?</h2>
              <p>If you’re in immediate danger or thinking of harming yourself, call your local emergency number: <strong>{EMERGENCY_NUMBER}</strong>.</p>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
