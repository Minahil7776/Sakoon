import { NextResponse } from "next/server";
import { getPsychologist, openSlots } from "@/lib/booking";

export async function GET(req) {
  const q = new URL(req.url).searchParams;
  const p = await getPsychologist(q.get("psychologistId") ?? "");
  if (!p) return NextResponse.json({ error: "Psychologist not found." }, { status: 404 });
  return NextResponse.json({ slots: await openSlots(p.id, q.get("date"), p.sessionMinutes) });
}
