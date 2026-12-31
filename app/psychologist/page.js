import Link from "next/link";
import { requirePsychologist } from "@/lib/psychologist";
import { getOwnProfile, computeCompleteness, visibilityOf, BOOKABLE_THRESHOLD } from "@/lib/profile";
import { prisma } from "@/lib/prisma";
import { InstantToggle, ResubmitButton } from "./controls";
import { respondToRequest } from "./actions";
import Overview from "@/components/PsychologistDashboard";
import { SECTION_HREF, STATUS } from "./ui";

export const metadata = { title: "Overview — Sakoon" };

export default async function OverviewPage() {
  const user = await requirePsychologist({ allowInactive: true });
  const currentMonthParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const chartSince = new Date(Date.UTC(
    Number(currentMonthParts.find((part) => part.type === "year").value),
    Number(currentMonthParts.find((part) => part.type === "month").value) - 6,
    1
  ));
  const [profile, requests, upcomingRows, completed, hours, recentCompleted, statusGroups, modeGroups, clientsSeen] = await Promise.all([
    getOwnProfile(user.id),
    user.status === "active"
      ? prisma.consultation.findMany({
          where: { psychologistId: user.id, status: "pending" },
          include: { client: { include: { user: { select: { fullName: true } } } } },
          orderBy: { scheduledAt: "asc" },
        })
      : Promise.resolve([]),
    user.status === "active"
      ? prisma.consultation.findMany({
          where: {
            psychologistId: user.id,
            status: { in: ["confirmed", "scheduled"] },
            scheduledAt: { gte: new Date() },
          },
          include: { client: { include: { user: { select: { fullName: true } } } } },
          orderBy: { scheduledAt: "asc" },
          take: 6,
        })
      : Promise.resolve([]),
    prisma.consultation.count({
      where: { psychologistId: user.id, status: "completed" },
    }),
    prisma.availability.findMany({
      where: { psychologistId: user.id },
      orderBy: [{ weekday: "asc" }, { startMinute: "asc" }],
      select: { weekday: true, startMinute: true, endMinute: true },
    }),
    prisma.consultation.findMany({
      where: { psychologistId: user.id, status: "completed", scheduledAt: { gte: chartSince } },
      select: { scheduledAt: true, amountPkr: true },
    }),
    prisma.consultation.groupBy({
      by: ["status"],
      where: { psychologistId: user.id },
      _count: { _all: true },
    }),
    prisma.consultation.groupBy({
      by: ["mode"],
      where: { psychologistId: user.id },
      _count: { _all: true },
    }),
    prisma.$queryRaw`
      SELECT COUNT(DISTINCT client_id)::int AS count
      FROM consultations
      WHERE psychologist_id = ${user.id}::uuid AND status = 'completed'
    `,
  ]);
  const completeness = computeCompleteness(profile);
  const visibility = visibilityOf(profile, completeness.percent);
  const next = completeness.missingEssential[0] ?? completeness.missingOptional[0];
  const status = STATUS[profile.verificationStatus];
  const toDisplay = (appointments) => appointments.map((appointment) => ({
    id: appointment.id,
    clientName: appointment.client.user.fullName,
    startsAt: appointment.scheduledAt,
    type: appointment.mode === "audio" ? "Audio" : "Video",
  }));
  const chartData = {
    recentCompleted,
    statusCounts: Object.fromEntries(statusGroups.map((group) => [group.status, group._count._all])),
    modeCounts: Object.fromEntries(modeGroups.map((group) => [group.mode, group._count._all])),
    clientsSeen: clientsSeen[0]?.count ?? 0,
  };
  const needsReview = ["rejected", "additional_info_required"].includes(profile.verificationStatus);
  const accountMessage = user.status === "suspended"
    ? "Your account is suspended. Booking and availability actions are paused. Contact Sakoon support if you think this is a mistake."
    : user.status === "deactivated"
      ? "Your account is deactivated. Booking and availability actions are unavailable. Contact Sakoon support for next steps."
      : "";
  let attention = null;
  if (user.status !== "active") {
    attention = { title: user.status === "suspended" ? "Account suspended" : "Account deactivated", message: accountMessage };
  } else if (needsReview) {
    attention = {
      title: status.title,
      message: profile.reviewNote ?? status.text,
      action: <Link className="p-btn" href="/psychologist/profile">Review and update profile</Link>,
      secondaryAction: completeness.meetsThreshold
        ? <ResubmitButton />
        : <Link className="p-btn" href={SECTION_HREF(completeness.missingEssential[0]?.section ?? "basic")}>Complete requirements to resubmit</Link>,
    };
  } else if (profile.verificationStatus === "pending") {
    attention = completeness.meetsThreshold
      ? { title: "Pending verification", message: "Your essential details are complete and your profile is in our review queue. We’ll update you here when the review is complete." }
      : {
          title: "Complete your profile for verification",
          message: "Your checklist shows which essential sections remain before your profile can enter review.",
          action: <Link className="p-btn" href={SECTION_HREF(completeness.missingEssential[0]?.section ?? "basic")}>Continue profile</Link>,
        };
  } else if (!visibility.visible) {
    attention = {
      title: "Your profile is not visible to clients yet",
      message: visibility.reason,
      action: <Link className="p-btn" href={SECTION_HREF(completeness.missingEssential[0]?.section ?? "basic")}>Update profile</Link>,
    };
  }

  return (
    <Overview
      user={{ id: user.id, name: user.fullName.split(" ")[0] }}
      live={visibility.visible}
      verified={profile.verificationStatus === "approved"}
      strength={completeness.percent}
      nextTip={next?.label}
      requests={toDisplay(requests)}
      upcoming={toDisplay(upcomingRows)}
      hours={hours}
      chartData={chartData}
      completed={completed}
      respondAction={respondToRequest}
      attention={attention}
      instantToggle={visibility.visible
        ? <InstantToggle enabled={profile.acceptsInstant} />
        : (
          <div className="p-availability">
            <strong>Availability</strong>
            <span>{user.status !== "active"
              ? "Unavailable while your account is inactive."
              : profile.verificationStatus !== "approved"
                ? "Available after your profile is verified."
                : `Reach ${BOOKABLE_THRESHOLD}% profile strength to accept bookings.`}</span>
          </div>
        )}
    />
  );
}
