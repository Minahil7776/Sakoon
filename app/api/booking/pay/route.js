import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { currentUser } from "@/lib/booking";

export async function POST(req) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  if (user.role !== "client") return NextResponse.json({ error: "Only client accounts can pay for sessions." }, { status: 403 });
  const body = await req.json().catch(() => null);
  const { bookingId } = body ?? {};
  if (typeof bookingId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(bookingId))
    return NextResponse.json({ error: "Invalid booking." }, { status: 400 });
  const booking = await prisma.consultation.findFirst({
    where: { id: bookingId, clientId: user.id, status: "pending_payment", holdExpiresAt: { gt: new Date() } },
  });
  if (!booking) return NextResponse.json({ error: "Your hold has expired. Choose a time again." }, { status: 410 });

  // Start your gateway checkout here and return { url }.
  // Set status "confirmed" only from the gateway's signature-verified webhook.
  return NextResponse.json({ error: "Online payment isn't set up yet." }, { status: 501 });
}
