import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession, destroySession, getPasswordChangeSession, passwordChangeFingerprint } from "@/lib/auth";
import { fieldErrors } from "@/lib/validation";
import { z } from "zod";

const passwordSchema = z.object({
  password: z.string().min(12, "Use a password with at least 12 characters."),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match.",
  path: ["confirmPassword"],
});

export async function POST(req) {
  const session = await getPasswordChangeSession();
  if (!session)
    return NextResponse.json({ errors: { form: "Your password-change session expired. Sign in again." } }, { status: 401 });

  const parsed = passwordSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success)
    return NextResponse.json({ errors: fieldErrors(parsed.error) }, { status: 400 });

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { id: true, email: true, role: true, status: true, passwordHash: true, mustChangePassword: true },
    });
    if (
      !user ||
      user.role !== "admin" ||
      user.status !== "active" ||
      !user.mustChangePassword ||
      session.passwordFingerprint !== passwordChangeFingerprint(user.passwordHash)
    ) {
      await destroySession();
      return NextResponse.json({ errors: { form: "This password-change request is no longer valid. Sign in again." } }, { status: 401 });
    }

    if (await bcrypt.compare(parsed.data.password, user.passwordHash))
      return NextResponse.json(
        { errors: { password: "Choose a password different from the temporary password." } },
        { status: 400 }
      );

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const activated = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.updateMany({
        where: {
          id: user.id,
          role: "admin",
          status: "active",
          mustChangePassword: true,
          passwordHash: user.passwordHash,
        },
        data: { passwordHash, mustChangePassword: false },
      });
      if (updated.count !== 1) return false;

      const deactivated = await tx.user.updateMany({
        where: { role: "admin", status: "active", id: { not: user.id } },
        data: { status: "deactivated" },
      });
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "admin.access_transferred",
          targetType: "user",
          targetId: user.id,
          metadata: { replacementEmail: user.email, deactivatedAdminCount: deactivated.count },
        },
      });
      return true;
    }, { isolationLevel: "Serializable" });

    if (!activated) {
      await destroySession();
      return NextResponse.json({ errors: { form: "This password-change request is no longer valid. Sign in again." } }, { status: 409 });
    }

    await createSession(user);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("password change failed", error.message);
    return NextResponse.json(
      { errors: { form: "We couldn't update your password. Please try again." } },
      { status: 500 }
    );
  }
}
