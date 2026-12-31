import bcrypt from "bcryptjs";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const hashToken = (token) => createHash("sha256").update(token).digest("hex");

const resetSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/, "This reset link is invalid or has expired."),
  password: z
    .string()
    .min(8, "Use at least 8 characters.")
    .regex(/[A-Za-z]/, "Include at least one letter.")
    .regex(/[0-9]/, "Include at least one number."),
  confirmPassword: z.string(),
}).superRefine((data, context) => {
  if (data.password !== data.confirmPassword) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["confirmPassword"],
      message: "Passwords do not match.",
    });
  }
  if (Buffer.byteLength(data.password, "utf8") > 72) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["password"],
      message: "Keep the password to 72 bytes or fewer.",
    });
  }
});

export async function POST(req) {
  const parsed = resetSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    const errors = {};
    for (const issue of parsed.error.issues) errors[issue.path[0] || "form"] ??= issue.message;
    return NextResponse.json({ errors }, { status: 400 });
  }

  try {
    const tokenHash = hashToken(parsed.data.token);
    const resetToken = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
        user: { select: { role: true } },
      },
    });
    const now = new Date();
    if (!resetToken || resetToken.expiresAt <= now) {
      return NextResponse.json(
        { errors: { form: "This reset link is invalid or has expired. Request a new one." } },
        { status: 400 }
      );
    }
    if (resetToken.user.role === "admin" && parsed.data.password.length < 12) {
      return NextResponse.json(
        { errors: { password: "Admin passwords must be at least 12 characters." } },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const changed = await prisma.$transaction(async (tx) => {
      const consumed = await tx.passwordResetToken.deleteMany({
        where: { id: resetToken.id, tokenHash, expiresAt: { gt: now } },
      });
      if (consumed.count !== 1) return false;

      await tx.user.update({
        where: { id: resetToken.userId },
        data: { passwordHash, mustChangePassword: false },
      });
      return true;
    });

    if (!changed) {
      return NextResponse.json(
        { errors: { form: "This reset link is invalid or has expired. Request a new one." } },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("reset password failed", error.message);
    return NextResponse.json(
      { errors: { form: "We couldn't reset your password. Please try again." } },
      { status: 500 }
    );
  }
}
