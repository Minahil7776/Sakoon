import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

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

function shape(a) {
  return {
    id: a.id,
    psychologist: a.psychologistId,
    psychologistName: a.psychologist.user.fullName,
    client: a.client.user.fullName,
    date: dateKey(a.scheduledAt),
    time: timeKey(a.scheduledAt),
    type: a.mode === "audio" ? "Audio" : "Video",
    fee: a.amountPkr,
    payment: "pay-at-session",
    notes: "",
    createdBy: "client",
    status: a.status,
    recordingConsent: a.recordingConsent,
  };
}

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  await prisma.consultation.updateMany({
    where: { status: "pending_payment", holdExpiresAt: { lte: new Date() } },
    data: { status: "cancelled", holdExpiresAt: null },
  });

  const include = {
    psychologist: { include: { user: { select: { fullName: true } } } },
    client: { include: { user: { select: { fullName: true } } } },
  };

  const rows = session.role === "psychologist"
    ? await prisma.consultation.findMany({ where: { psychologistId: session.userId }, include, orderBy: { scheduledAt: "asc" } })
    : await prisma.consultation.findMany({ where: { clientId: session.userId }, include, orderBy: { scheduledAt: "asc" } });

  return NextResponse.json(rows.map(shape));
}

export async function PATCH(req) {
  const session = await getSession();
  if (!session || session.role !== "psychologist") return NextResponse.json({ error: "Please sign in as a psychologist." }, { status: 403 });

  const { id, status } = await req.json();
  const allowed = { confirmed: "confirmed", declined: "declined", completed: "completed", cancelled: "cancelled" };
  if (!allowed[status]) return NextResponse.json({ error: "Invalid status." }, { status: 400 });

  const result = await prisma.consultation.updateMany({
    where: { id, psychologistId: session.userId, ...(status === "confirmed" ? { status: "pending" } : {}) },
    data: {
      status: allowed[status],
      ...(status === "completed" ? { completedAt: new Date() } : {}),
    },
  });
  if (!result.count) return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
