import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { currentUser, getPsychologist, openSlots, HOLD_MS, CONSENT_POLICY_VERSION } from "@/lib/booking";

const fail = (error, status) => NextResponse.json({ error }, { status });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

class BookingError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function POST(req) {
  const user = await currentUser();
  if (!user) return fail("Please log in to continue.", 401);
  if (user.role !== "client") return fail("Only client accounts can book sessions.", 403);

  const body = await req.json().catch(() => null);
  const { psychologistId, startsAt, mode, termsAccepted, recordingConsent } = body ?? {};
  if (typeof psychologistId !== "string" || !UUID.test(psychologistId) || !["video", "audio"].includes(mode))
    return fail("Invalid booking.", 400);
  if (termsAccepted !== true || typeof recordingConsent !== "boolean")
    return fail("Review and accept the booking terms before continuing.", 400);
  if (typeof startsAt !== "string") return fail("Choose a time.", 400);
  const start = new Date(startsAt);
  if (Number.isNaN(start.getTime())) return fail("Choose a time.", 400);

  try {
    const p = await getPsychologist(psychologistId);
    if (!p) return fail("This psychologist isn't available for booking.", 404);
    if (!p.fee) return fail("This psychologist can't be booked online yet.", 409);

    const date = new Date(start.getTime() + 5 * 3600000).toISOString().slice(0, 10);
    const booking = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${`${p.id}:${start.toISOString()}`}))`;
      const now = new Date();
      await tx.consultation.updateMany({
        where: {
          status: "pending_payment",
          OR: [{ holdExpiresAt: { lte: now } }, { clientId: user.id }],
        },
        data: { status: "cancelled", holdExpiresAt: null },
      });
      if (!(await openSlots(p.id, date, p.sessionMinutes, tx)).includes(start.toISOString()))
        throw new BookingError("That time is no longer free. Choose another.", 409);

      return tx.consultation.create({
        data: {
          clientId: user.id,
          psychologistId: p.id,
          scheduledAt: start,
          mode,
          amountPkr: p.fee,
          status: "pending_payment",
          holdExpiresAt: new Date(now.getTime() + HOLD_MS),
          termsAcceptedAt: now,
          consentPolicyVersion: CONSENT_POLICY_VERSION,
          recordingConsent,
          recordingConsentAt: recordingConsent ? now : null,
        },
        select: { id: true, amountPkr: true, holdExpiresAt: true, recordingConsent: true },
      });
    }, { isolationLevel: "Serializable" });
    return NextResponse.json({
      booking: {
        id: booking.id,
        fee: booking.amountPkr,
        holdExpiresAt: booking.holdExpiresAt,
        recordingConsent: booking.recordingConsent,
      },
    });
  } catch (err) {
    if (err instanceof BookingError) return fail(err.message, err.status);
    if (err.code === "P2034") return fail("That time was just taken. Choose another.", 409);
    console.error("booking failed", err.message);
    return fail("We couldn't hold that time. Please try again.", 500);
  }
}
