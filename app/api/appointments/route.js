import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

const SLOTS = ["10:00 AM", "11:15 AM", "1:00 PM", "2:00 PM", "3:15 PM", "4:30 PM", "6:00 PM"];

function dateKey(date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function timeKey(date) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Karachi",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

function parseScheduledAt(date, time) {
  const match = time.match(/^(\d{1,2}):(\d{2}) (AM|PM)$/);
  if (!match) return null;
  let hour = Number(match[1]) % 12;
  if (match[3] === "PM") hour += 12;
  const utc = new Date(`${date}T${String(hour).padStart(2, "0")}:${match[2]}:00Z`);
  utc.setUTCHours(utc.getUTCHours() - 5);
  return utc;
}

function shape(a) {
  return {
    id: a.id,
    psychologist: a.psychologistId,
    psychologistName: a.psychologist.user.fullName,
    client: a.client.user.fullName,
    date: dateKey(a.scheduledAt),
    time: timeKey(a.scheduledAt),
    type: "Video",
    fee: a.amountPkr,
    payment: "pay-at-session",
    notes: "",
    createdBy: "client",
    status: a.status,
  };
}

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const include = {
    psychologist: { include: { user: { select: { fullName: true } } } },
    client: { include: { user: { select: { fullName: true } } } },
  };

  const rows = session.role === "psychologist"
    ? await prisma.consultation.findMany({ where: { psychologistId: session.userId }, include, orderBy: { scheduledAt: "asc" } })
    : await prisma.consultation.findMany({ where: { clientId: session.userId }, include, orderBy: { scheduledAt: "asc" } });

  return NextResponse.json(rows.map(shape));
}

export async function POST(req) {
  const session = await getSession();
  if (!session || session.role !== "client") return NextResponse.json({ error: "Please sign in as a client." }, { status: 403 });

  const body = await req.json();
  const psychologistId = body.psychologistId;
  if (!body.client?.trim() || !body.date || !SLOTS.includes(body.time)) {
    return NextResponse.json({ error: "Name, date and a valid time are required." }, { status: 400 });
  }
  if (!psychologistId) return NextResponse.json({ error: "Choose a psychologist." }, { status: 400 });

  const scheduledAt = parseScheduledAt(body.date, body.time);
  if (!scheduledAt) return NextResponse.json({ error: "Choose a valid time." }, { status: 400 });
  if (scheduledAt <= new Date()) return NextResponse.json({ error: "Choose a future date and time." }, { status: 400 });

  const profile = await prisma.psychologistProfile.findUnique({
    where: { userId: psychologistId },
    include: { user: { select: { status: true, fullName: true } } },
  });
  if (!profile || profile.verificationStatus !== "approved" || profile.profileStrength < 80 || profile.user.status !== "active") {
    return NextResponse.json({ error: "This psychologist is not available for booking." }, { status: 400 });
  }

  const conflict = await prisma.consultation.findFirst({
    where: {
      psychologistId,
      scheduledAt,
      status: { notIn: ["cancelled", "declined"] },
    },
  });
  if (conflict) return NextResponse.json({ error: "That time is already booked." }, { status: 409 });

  const created = await prisma.consultation.create({
    data: {
      clientId: session.userId,
      psychologistId,
      scheduledAt,
      status: "pending",
      amountPkr: profile.consultationFee || 0,
    },
  });

  const complete = await prisma.consultation.findUnique({
    where: { id: created.id },
    include: {
      psychologist: { include: { user: { select: { fullName: true } } } },
      client: { include: { user: { select: { fullName: true } } } },
    },
  });
  return NextResponse.json(shape(complete), { status: 201 });
}

export async function PATCH(req) {
  const session = await getSession();
  if (!session || session.role !== "psychologist") return NextResponse.json({ error: "Please sign in as a psychologist." }, { status: 403 });

  const { id, status } = await req.json();
  const allowed = { confirmed: "confirmed", declined: "declined", completed: "completed", cancelled: "cancelled" };
  if (!allowed[status]) return NextResponse.json({ error: "Invalid status." }, { status: 400 });

  const result = await prisma.consultation.updateMany({
    where: { id, psychologistId: session.userId },
    data: {
      status: allowed[status],
      ...(status === "completed" ? { completedAt: new Date() } : {}),
    },
  });
  if (!result.count) return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
