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
        cta={<Link href={`/psychologists/${encodeURIComponent(id)}/book`} className="pp-cta">Book a session</Link>}
      />
    </>
  );
}
