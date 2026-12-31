import "./psychologist.css";
import { requirePsychologist } from "@/lib/psychologist";
import { getOwnProfile } from "@/lib/profile";
import { PsychShell } from "@/components/PsychologistDashboard";

export const metadata = { title: "Psychologist — Sakoon", robots: { index: false, follow: false } };

export default async function PsychologistLayout({ children }) {
  const user = await requirePsychologist({ allowInactive: true });
  const profile = await getOwnProfile(user.id);

  return <PsychShell user={user} profile={profile}>{children}</PsychShell>;
}
