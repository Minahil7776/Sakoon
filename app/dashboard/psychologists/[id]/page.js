import Link from "next/link";
import { notFound } from "next/navigation";
import { requireClient } from "@/lib/client";
import { getPublicProfile } from "@/lib/profile";
import PublicProfile from "@/components/PublicProfile";

export const metadata = { title: "Psychologist profile — Sakoon" };

export default async function PsychologistPage({ params }) {
  await requireClient();
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound();

  // Returns null unless the psychologist is verified, at least 80% complete and active.
  const profile = await getPublicProfile(id);
  if (!profile) notFound();

  return (
    <>
      <nav className="c-crumbs" aria-label="Breadcrumb">
        <Link href="/dashboard/psychologists">Find a psychologist</Link>
        <span aria-hidden="true">›</span>
        <span>{profile.user.fullName}</span>
      </nav>
      <PublicProfile
        profile={profile}
        cta={<><button className="pp-cta" disabled>Booking opens soon</button>
          <p className="pp-muted" style={{ marginTop: 10, fontSize: "0.84rem" }}>Scheduling and payments are coming in the next release.</p></>}
      />
    </>
  );
}
