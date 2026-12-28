import bcrypt from "bcryptjs";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { parseRegistration, fieldErrors } from "@/lib/validation";
import { syncStrength } from "@/lib/profile";
import { sendRegistrationVerificationEmail } from "@/lib/mailer";

const CODE_TTL_MS = 10 * 60 * 1000;
const RESEND_DELAY_MS = 60 * 1000;
const MAX_CODE_ATTEMPTS = 5;

function digestCode(email, code) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is required to issue verification codes.");
  return createHmac("sha256", secret).update(`${email}:${code}`).digest("hex");
}

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  try {
    if (body?.action === "send-code") {
      const parsed = parseRegistration(body.registration);
      if (!parsed.success)
        return NextResponse.json({ errors: fieldErrors(parsed.error) }, { status: 400 });

      const d = parsed.data;
      const existingUser = await prisma.user.findUnique({
        where: { email: d.email },
        select: { id: true },
      });
      if (existingUser)
        return NextResponse.json(
          { errors: { email: "An account with this email already exists. Try signing in." } },
          { status: 409 }
        );

      const now = new Date();
      await prisma.registrationVerification.deleteMany({ where: { expiresAt: { lte: now } } });
      const existingChallenge = await prisma.registrationVerification.findUnique({
        where: { email: d.email },
        select: { createdAt: true },
      });
      if (existingChallenge && now.getTime() - existingChallenge.createdAt.getTime() < RESEND_DELAY_MS)
        return NextResponse.json(
          { errors: { form: "Please wait a minute before requesting another code." } },
          { status: 429 }
        );

      const code = randomInt(0, 1000000).toString().padStart(6, "0");
      const codeHash = digestCode(d.email, code);

      await prisma.registrationVerification.upsert({
        where: { email: d.email },
        create: {
          email: d.email,
          codeHash,
          expiresAt: new Date(now.getTime() + CODE_TTL_MS),
          attempts: 0,
        },
        update: {
          codeHash,
          expiresAt: new Date(now.getTime() + CODE_TTL_MS),
          attempts: 0,
          createdAt: now,
        },
      });

      try {
        await sendRegistrationVerificationEmail(d.email, code);
      } catch (err) {
        await prisma.registrationVerification.deleteMany({ where: { email: d.email, codeHash } });
        console.error("registration verification email failed", err.message);
        return NextResponse.json(
          { errors: { form: "We couldn't send your verification code. Please try again shortly." } },
          { status: 503 }
        );
      }

      return NextResponse.json({ ok: true, codeSent: true });
    }

    if (body?.action === "verify-code") {
      const parsed = parseRegistration(body.registration);
      if (!parsed.success)
        return NextResponse.json({ errors: fieldErrors(parsed.error) }, { status: 400 });
      const d = parsed.data;
      const email = d.email;
      const code = typeof body.code === "string" ? body.code.trim() : "";
      if (!/^\d{6}$/.test(code))
        return NextResponse.json({ errors: { verificationCode: "Enter the 6-digit code from your email." } }, { status: 400 });

      const challenge = await prisma.registrationVerification.findUnique({ where: { email } });
      const now = new Date();
      if (!challenge || challenge.expiresAt <= now)
        return NextResponse.json(
          { errors: { form: "Your code has expired. Go back and request a new one." } },
          { status: 400 }
        );
      if (challenge.attempts >= MAX_CODE_ATTEMPTS)
        return NextResponse.json(
          { errors: { verificationCode: "Too many incorrect attempts. Go back and request a new code." } },
          { status: 429 }
        );

      const expected = Buffer.from(challenge.codeHash, "hex");
      const received = Buffer.from(digestCode(email, code), "hex");
      if (!timingSafeEqual(expected, received)) {
        const result = await prisma.registrationVerification.updateMany({
          where: {
            email,
            codeHash: challenge.codeHash,
            expiresAt: { gt: now },
            attempts: { lt: MAX_CODE_ATTEMPTS },
          },
          data: { attempts: { increment: 1 } },
        });
        return NextResponse.json(
          {
            errors: {
              verificationCode: result.count
                ? "That code isn't correct. Check your email and try again."
                : "Too many incorrect attempts. Go back and request a new code.",
            },
          },
          { status: result.count ? 400 : 429 }
        );
      }

      const passwordHash = await bcrypt.hash(d.password, 12);
      const user = await prisma.$transaction(async (tx) => {
        const consumed = await tx.registrationVerification.deleteMany({
          where: { email, codeHash: challenge.codeHash, expiresAt: { gt: now }, attempts: { lt: MAX_CODE_ATTEMPTS } },
        });
        if (consumed.count !== 1) return null;

        return tx.user.create({
          data: {
            fullName: d.fullName,
            email: d.email,
            phone: d.phone,
            role: d.role,
            passwordHash,
            emailVerified: true,
            ...(d.role === "client"
              ? { clientProfile: { create: {} } }
              : {
                  psychologistProfile: {
                    create: {
                      title: d.title,
                      specializations: {
                        create: [{
                          isPrimary: true,
                          specialization: {
                            connectOrCreate: {
                              where: { name: d.specialization },
                              create: { name: d.specialization },
                            },
                          },
                        }],
                      },
                    },
                  },
                }),
          },
          select: { id: true, role: true },
        });
      });

      if (!user)
        return NextResponse.json(
          { errors: { form: "Your code is no longer valid. Go back and request a new one." } },
          { status: 400 }
        );
      if (user.role === "psychologist") await syncStrength(user.id).catch(() => {});
      await createSession(user);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ errors: { form: "Invalid registration request." } }, { status: 400 });
  } catch (err) {
    if (err.code === "P2002")
      return NextResponse.json(
        { errors: { email: "An account with this email already exists. Try signing in." } },
        { status: 409 }
      );
    console.error("register failed", err.message);
    return NextResponse.json(
      { errors: { form: "We couldn't complete your registration. Please try again." } },
      { status: 500 }
    );
  }
}
