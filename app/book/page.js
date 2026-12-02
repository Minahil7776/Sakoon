import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { requireClient } from "@/lib/client";
import { getPublicProfile } from "@/lib/profile";
import AppointmentForm from "@/components/booking/AppointmentForm";
import s from "./page.module.css";

export const metadata = { title: "Book a session — Sakoon" };

export default async function BookingPage({ searchParams }) {
  const user = await requireClient();
  const params = await searchParams;
  const psychologistId = params?.psychologist;
  if (!psychologistId) redirect("/dashboard/psychologists");

  const profile = await getPublicProfile(psychologistId);
  if (!profile) notFound();

  return (
    <div className={s.page}>
      <header className={s.top}>
        <Link href="/dashboard" className={s.brand}>Sakoon</Link>
        <Link href="/dashboard/appointments" className={s.ghost}>My appointments</Link>
      </header>
      <main className={s.main}>
        <div className={s.heading}>
          <p>Book a consultation</p>
          <h1>Choose a time with {profile.user.fullName}</h1>
        </div>
        <div className={s.grid}>
          <section className={s.panel}>
            <header className={s.panelHead}><h2>Request an appointment</h2><span>PKT</span></header>
            <AppointmentForm
              psychologistId={psychologistId}
              defaultName={user.fullName}
            />
          </section>
          <aside className={s.summary}>
            <div className={s.avatar}>{profile.photoUrl
              ? <img src={profile.photoUrl} alt="" />
              : userInitials(profile.user.fullName)}</div>
            <h2>{profile.user.fullName}</h2>
            <p>{profile.title || "Psychologist"}{profile.institution ? ` · ${profile.institution}` : ""}</p>
            <dl>
              <div><dt>Session</dt><dd>{profile.sessionDuration || 45} minutes</dd></div>
              <div><dt>Fee</dt><dd>{profile.consultationFee ? `Rs ${profile.consultationFee.toLocaleString("en-PK")}` : "To confirm"}</dd></div>
              <div><dt>Format</dt><dd>Secure video</dd></div>
            </dl>
          </aside>
        </div>
      </main>
    </div>
  );
}

function userInitials(name) {
  return name.split(" ").filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
}
