import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getPublicProfile } from "@/lib/profile";

export const SESSION_MINUTES = 50;
export const HOLD_MS = 15 * 60 * 1000;
export const CONSENT_POLICY_VERSION = "v1";

export async function currentUser() {
  const session = await getSession();
  if (!session?.userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, fullName: true, role: true, status: true },
  });
  if (!user || user.status !== "active" || user.role !== session.role) return null;
  return { id: user.id, fullName: user.fullName, role: user.role };
}

export async function getPsychologist(id) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;
  const profile = await getPublicProfile(id);
  if (!profile) return null;
  return {
    id,
    name: profile.user.fullName,
    title: profile.title ?? "Psychologist",
    fee: profile.consultationFee,
    sessionMinutes: profile.sessionDuration || SESSION_MINUTES,
  };
}

export async function openSlots(psychologistId, date, sessionMinutes = SESSION_MINUTES, db = prisma) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? "")) return [];
  const [year, month, day] = date.split("-").map(Number);
  const calendarDay = new Date(Date.UTC(year, month - 1, day));
  if (
    calendarDay.getUTCFullYear() !== year ||
    calendarDay.getUTCMonth() !== month - 1 ||
    calendarDay.getUTCDate() !== day
  ) return [];

  const midnight = new Date(calendarDay.getTime() - 5 * 60 * 60 * 1000);
  const nextMidnight = new Date(midnight.getTime() + 24 * 60 * 60 * 1000);
  const now = new Date();
  const [hours, taken] = await Promise.all([
    db.availability.findMany({ where: { psychologistId, weekday: calendarDay.getUTCDay() } }),
    db.consultation.findMany({
      where: {
        psychologistId,
        scheduledAt: { gte: midnight, lt: nextMidnight },
        OR: [
          { status: { in: ["pending", "scheduled", "confirmed"] } },
          { status: "pending_payment", holdExpiresAt: { gt: now } },
        ],
      },
      select: { scheduledAt: true },
    }),
  ]);
  const busy = new Set(taken.map((booking) => booking.scheduledAt.getTime()));
  const slots = [];
  for (const hoursOfDay of hours) {
    for (let minute = hoursOfDay.startMinute; minute + sessionMinutes <= hoursOfDay.endMinute; minute += 60) {
      const timestamp = midnight.getTime() + minute * 60000;
      if (timestamp > now.getTime() && !busy.has(timestamp))
        slots.push(new Date(timestamp).toISOString());
    }
  }
  return [...new Set(slots)].sort();
}
