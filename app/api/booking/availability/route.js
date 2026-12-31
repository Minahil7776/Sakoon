import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePsychologist } from "@/lib/psychologist";
import { getOwnProfile } from "@/lib/profile";
import { SESSION_MINUTES } from "@/lib/booking";

const DAYS_PER_WEEK = 7;

export async function GET() {
  const user = await requirePsychologist({ allowInactive: true });
  const availability = await prisma.availability.findMany({
    where: { psychologistId: user.id },
    orderBy: { weekday: "asc" },
    select: { weekday: true, startMinute: true, endMinute: true },
  });
  return NextResponse.json({ availability });
}

export async function PUT(req) {
  const user = await requirePsychologist({ allowInactive: true });
  const body = await req.json().catch(() => null);
  if (!Array.isArray(body?.availability) || body.availability.length > DAYS_PER_WEEK)
    return NextResponse.json({ error: "Submit weekly availability for up to seven days." }, { status: 400 });

  const profile = await getOwnProfile(user.id);
  const sessionMinutes = profile.sessionDuration || SESSION_MINUTES;
  const days = new Set();
  for (const item of body.availability) {
    if (
      !item || typeof item !== "object" ||
      !Number.isInteger(item.weekday) || item.weekday < 0 || item.weekday > 6 ||
      !Number.isInteger(item.startMinute) || item.startMinute < 0 || item.startMinute >= 1440 ||
      !Number.isInteger(item.endMinute) || item.endMinute > 1440 ||
      item.endMinute - item.startMinute < sessionMinutes ||
      days.has(item.weekday)
    ) return NextResponse.json(
      { error: `Each selected day needs one valid time range of at least ${sessionMinutes} minutes.` },
      { status: 400 }
    );
    days.add(item.weekday);
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.availability.deleteMany({ where: { psychologistId: user.id } });
      if (body.availability.length) {
        await tx.availability.createMany({
          data: body.availability.map((item) => ({
            psychologistId: user.id,
            weekday: item.weekday,
            startMinute: item.startMinute,
            endMinute: item.endMinute,
          })),
        });
      }
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("availability save failed", error.message);
    return NextResponse.json({ error: "We couldn't save your availability. Please try again." }, { status: 500 });
  }
}
