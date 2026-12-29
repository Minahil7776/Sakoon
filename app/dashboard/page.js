import { prisma } from "@/lib/prisma";
import { requireClient } from "@/lib/client";
import { ORDER } from "@/lib/search";
import Dashboard from "./Dashboard";

export const metadata = { title: "Home — Sakoon" };

const ACTIVE_STATUSES = ["pending", "scheduled", "confirmed"];

const feeLabel = (amount) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(amount);

const durationLabel = (start, now) => {
  if (!start) return "New to Sakoon";

  const weeks = Math.floor(
    (now.getTime() - start.getTime()) / (7 * 24 * 60 * 60 * 1000)
  );

  if (weeks < 1) return "Less than a week";
  if (weeks === 1) return "1 week";
  return `${weeks} weeks`;
};

export default async function ClientHome() {
  const user = await requireClient();
  const now = new Date();
  const upcomingWhere = {
    clientId: user.id,
    status: { in: ACTIVE_STATUSES },
    scheduledAt: { gte: now },
  };
  const sharedNoteWhere = {
    sharedWithClient: true,
    consultation: { clientId: user.id },
  };

  const [
    upcoming,
    history,
    completedSessions,
    upcomingCount,
    notesCount,
    journalCount,
    firstCompleted,
  ] = await Promise.all([
    prisma.consultation.findMany({
      where: upcomingWhere,
      orderBy: { scheduledAt: "asc" },
      take: 3,
      include: {
        psychologist: {
          include: { user: { select: { fullName: true } } },
        },
      },
    }),
    prisma.consultation.findMany({
      where: { clientId: user.id, status: "completed" },
      orderBy: { scheduledAt: "desc" },
      take: 8,
      include: {
        psychologist: {
          include: { user: { select: { fullName: true } } },
        },
      },
    }),
    prisma.consultation.count({
      where: { clientId: user.id, status: "completed" },
    }),
    prisma.consultation.count({ where: upcomingWhere }),
    prisma.clinicalNote.count({ where: sharedNoteWhere }),
    prisma.journalEntry.count({ where: { clientId: user.id } }),
    prisma.consultation.findFirst({
      where: { clientId: user.id, status: "completed" },
      orderBy: { scheduledAt: "asc" },
      select: { scheduledAt: true },
    }),
  ]);

  return (
    <Dashboard
      user={{
        firstName: user.fullName.split(/\s+/).filter(Boolean)[0] || "there",
      }}
      careDuration={durationLabel(firstCompleted?.scheduledAt, now)}
      completedSessions={completedSessions}
      upcomingCount={upcomingCount}
      appointments={upcoming.map((appointment) => ({
        id: appointment.id,
        doctorName: appointment.psychologist.user.fullName,
        startsAt: appointment.scheduledAt.toISOString(),
        type: `${appointment.psychologist.sessionDuration || 45}-minute video session`,
        href: "/dashboard/appointments",
      }))}
      history={history.map((appointment) => ({
        id: appointment.id,
        doctorName: appointment.psychologist.user.fullName,
        startsAt: appointment.scheduledAt.toISOString(),
        status: "Completed",
        fee: feeLabel(appointment.amountPkr),
      }))}
      notesCount={notesCount}
      journalCount={journalCount}
    />
  );
}
