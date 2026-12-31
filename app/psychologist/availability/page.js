import { requirePsychologist } from "@/lib/psychologist";
import { prisma } from "@/lib/prisma";
import { getOwnProfile } from "@/lib/profile";
import ProfileEditor from "@/components/ProfileEditor";

export const metadata = { title: "Availability — Sakoon" };

export default async function AvailabilityPage() {
  const user = await requirePsychologist({ allowInactive: true });
  const [hours, profile] = await Promise.all([
    prisma.availability.findMany({
      where: { psychologistId: user.id },
      orderBy: [{ weekday: "asc" }, { startMinute: "asc" }],
      select: { weekday: true, startMinute: true, endMinute: true },
    }),
    getOwnProfile(user.id),
  ]);
  return <ProfileEditor hours={hours} sessionMinutes={profile.sessionDuration || 50} initialTab="availability">{null}</ProfileEditor>;
}
