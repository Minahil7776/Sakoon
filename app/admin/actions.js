"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { BOOKABLE_THRESHOLD, computeCompleteness } from "@/lib/profile";
import { sendAdminTransferEmail, verifyMailTransport } from "@/lib/mailer";

const statusSchema = z.object({
  userId: z.string().uuid(),
  status: z.enum(["active", "suspended", "deactivated"]),
  reason: z.string().trim().max(300).optional(),
});

export async function setUserStatus(input) {
  const admin = await requireAdmin();
  const parsed = statusSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request." };
  const { userId, status, reason } = parsed.data;

  if (userId === admin.id) return { ok: false, error: "You can't change your own account status." };

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, status: true, email: true },
  });
  if (!target) return { ok: false, error: "User not found." };
  if (target.role === "admin") return { ok: false, error: "Admin accounts can't be changed here." };
  if (target.status === status) return { ok: true };

  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { status } }),
    prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: "user.status_changed",
        targetType: "user",
        targetId: userId,
        metadata: { email: target.email, from: target.status, to: status, reason: reason || null },
      },
    }),
  ]);

  revalidatePath("/admin", "layout");
  if (target.role === "psychologist") {
    revalidatePath("/dashboard", "page");
    revalidatePath("/dashboard/psychologists", "page");
  }
  return { ok: true };
}

const adminTransferSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(12, "Use a password with at least 12 characters."),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match.",
  path: ["confirmPassword"],
});

export async function transferAdminAccess(input) {
  const admin = await requireAdmin();
  const parsed = adminTransferSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const { email, password } = parsed.data;
  try {
    await verifyMailTransport();
  } catch (error) {
    console.error("admin notification SMTP check failed", error.message);
    return { ok: false, error: "Cannot connect to the SMTP sandbox. Admin access was not transferred." };
  }

  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const result = await prisma.$transaction(async (tx) => {
      const currentAdmin = await tx.user.findUnique({
        where: { id: admin.id },
        select: { id: true, role: true, status: true },
      });
      if (currentAdmin?.role !== "admin" || currentAdmin.status !== "active")
        return { ok: false, error: "Your admin access is no longer active. Sign in again." };

      const existing = await tx.user.findUnique({
        where: { email },
        select: { id: true, role: true },
      });
      if (existing?.id === admin.id)
        return { ok: false, error: "Enter a different email so your admin access remains available until the replacement signs in." };
      if (existing && existing.role !== "admin")
        return { ok: false, error: "That email belongs to a non-admin account. Enter a different email address." };

      const replacement = existing
        ? await tx.user.update({
            where: { id: existing.id },
            data: { passwordHash, status: "active", mustChangePassword: true },
            select: { id: true },
          })
        : await tx.user.create({
            data: {
              fullName: "Administrator",
              email,
              passwordHash,
              role: "admin",
              status: "active",
              mustChangePassword: true,
            },
            select: { id: true },
          });
      await tx.auditLog.create({
        data: {
          actorId: admin.id,
          action: "admin.access_transfer_started",
          targetType: "user",
          targetId: replacement.id,
          metadata: { replacementEmail: email, accountReused: !!existing },
        },
      });

      return { ok: true, accountReused: !!existing };
    }, { isolationLevel: "Serializable" });

    if (!result.ok) return result;
    let emailSent = true;
    let passwordIncluded = false;
    try {
      ({ passwordIncluded } = await sendAdminTransferEmail(email, password));
    } catch (error) {
      console.error("new admin notification email failed", error.message);
      emailSent = false;
    }

    revalidatePath("/admin", "layout");
    return { ok: true, emailSent, passwordIncluded, accountReused: result.accountReused };
  } catch (error) {
    if (error?.code === "P2002")
      return { ok: false, error: "Another account claimed that email during the transfer. Refresh and try again." };
    if (error?.code === "P2034")
      return { ok: false, error: "Another admin transfer happened at the same time. Refresh and try again." };
    throw error;
  }
}

const reviewSchema = z
  .object({
    userId: z.string().uuid(),
    decision: z.enum(["approved", "rejected", "additional_info_required"]),
    note: z.string().trim().max(500).optional(),
  })
  .refine((d) => d.decision === "approved" || (d.note && d.note.length >= 5), {
    message: "Please explain your decision (at least 5 characters). The applicant will see it.",
    path: ["note"],
  });

export async function reviewPsychologist(input) {
  const admin = await requireAdmin();
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { userId, decision, note } = parsed.data;

  const profile = await prisma.psychologistProfile.findUnique({
    where: { userId },
    include: {
      user: { select: { fullName: true, email: true } },
      specializations: true,
      qualifications: true,
      workExperiences: true,
    },
  });
  if (!profile) return { ok: false, error: "Psychologist not found." };
  const profileStrength = computeCompleteness(profile).percent;
  if (decision === "approved" && profileStrength < BOOKABLE_THRESHOLD)
    return { ok: false, error: `The psychologist must complete at least ${BOOKABLE_THRESHOLD}% of their profile before approval.` };

  await prisma.$transaction([
    prisma.psychologistProfile.update({
      where: { userId },
      data: {
        verificationStatus: decision,
        profileStrength,
        reviewNote: decision === "approved" ? null : note,
        reviewedAt: new Date(),
        reviewedBy: admin.id,
      },
    }),
    prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: "psychologist.reviewed",
        targetType: "psychologist",
        targetId: userId,
        metadata: {
          name: profile.user.fullName,
          email: profile.user.email,
          decision,
          note: note || null,
        },
      },
    }),
  ]);

  revalidatePath("/admin", "layout");
  revalidatePath("/dashboard", "page");
  revalidatePath("/dashboard/psychologists", "page");
  return { ok: true };
}
