import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendPasswordResetEmail } from "@/lib/mailer";

const TOKEN_TTL_MS = 30 * 60 * 1000;
const RESEND_DELAY_MS = 60 * 1000;
const GENERIC_RESPONSE = {
  ok: true,
  message: "If an account exists for that email, a password reset link will be sent.",
};

const requestSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254),
});

const hashToken = (token) => createHash("sha256").update(token).digest("hex");

export async function POST(req) {
  const parsed = requestSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { errors: { email: parsed.error.issues[0].message } },
      { status: 400 }
    );
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true, email: true },
    });
    if (!user) return NextResponse.json(GENERIC_RESPONSE);

    const now = new Date();
    const currentToken = await prisma.passwordResetToken.findUnique({
      where: { userId: user.id },
      select: { createdAt: true },
    });
    if (currentToken && now.getTime() - currentToken.createdAt.getTime() < RESEND_DELAY_MS) {
      return NextResponse.json(GENERIC_RESPONSE);
    }

    const token = randomBytes(32).toString("hex");
    const tokenHash = hashToken(token);
    await prisma.passwordResetToken.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        tokenHash,
        expiresAt: new Date(now.getTime() + TOKEN_TTL_MS),
      },
      update: {
        tokenHash,
        expiresAt: new Date(now.getTime() + TOKEN_TTL_MS),
        createdAt: now,
      },
    });

    try {
      await sendPasswordResetEmail(user.email, token);
    } catch (error) {
      await prisma.passwordResetToken.deleteMany({
        where: { userId: user.id, tokenHash },
      });
      console.error("password reset email failed", error.message);
    }

    return NextResponse.json(GENERIC_RESPONSE);
  } catch (error) {
    if (error.code === "P2002") return NextResponse.json(GENERIC_RESPONSE);
    console.error("forgot password failed", error.message);
    return NextResponse.json(
      { errors: { form: "We couldn't process your request. Please try again." } },
      { status: 500 }
    );
  }
}
